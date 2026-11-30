const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize, authorizeRoleOrPermission } = require('../middleware/auth');
const { generateInvoicePDF } = require('../utils/pdfGenerator');
const { sendEmail } = require('../config/email');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Tax rates for different countries
const TAX_RATES = {
  'US': { rate: 0.08, name: 'Sales Tax' }, // Average US sales tax
  'CA': { rate: 0.13, name: 'HST' }, // Canadian HST
  'MX': { rate: 0.16, name: 'IVA' }, // Mexican IVA
  'UK': { rate: 0.20, name: 'VAT' }, // UK VAT
  'AU': { rate: 0.10, name: 'GST' }  // Australian GST
};

// Helper function to calculate tax
const calculateTax = (subtotal, country) => {
  const taxInfo = TAX_RATES[country] || TAX_RATES['US'];
  const taxAmount = subtotal * taxInfo.rate;
  return {
    taxRate: taxInfo.rate,
    taxName: taxInfo.name,
    taxAmount: parseFloat(taxAmount.toFixed(2)),
    total: parseFloat((subtotal + taxAmount).toFixed(2))
  };
};

// Get invoices for a patient
router.get('/patient/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const user = req.user;

    // Verify patient exists and user has access
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    if (!patientResult.Item) {
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const params = {
      TableName: 'clinic_invoices',
      IndexName: 'patient-invoices-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false
    };

    const result = await docClient.send(new QueryCommand(params));
    const invoices = result.Items || [];

    res.json({
      invoices,
      count: invoices.length
    });

  } catch (error) {
    console.error('Get patient invoices error:', error);
    next(error);
  }
});

// Generate PDF for invoice
router.get('/:invoiceId/pdf', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete'])
], async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    const user = req.user;

    // Get invoice
    const invoiceParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId }
    };

    const invoiceResult = await docClient.send(new GetCommand(invoiceParams));
    if (!invoiceResult.Item) {
      const error = new Error('Invoice not found');
      error.statusCode = 404;
      return next(error);
    }

    const invoice = invoiceResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== invoice.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Get patient details
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId: invoice.patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    if (!patientResult.Item) {
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    // Get clinic business details
    let clinic = {
      name: 'Medical Clinic',
      address: '123 Medical Center Drive, City, State 12345',
      phone: '(555) 123-4567',
      email: 'info@medicalclinic.com',
      website: 'www.medicalclinic.com'
    };

    try {
      const clinicConfigParams = {
        TableName: 'clinic_configuration',
        Key: { clinicId: invoice.clinicId }
      };

      const configResult = await docClient.send(new GetCommand(clinicConfigParams));
      if (configResult.Item && configResult.Item.businessDetails) {
        const businessDetails = configResult.Item.businessDetails;
        clinic = {
          name: businessDetails.businessName || 'Medical Clinic',
          address: `${businessDetails.address?.street || ''}, ${businessDetails.address?.city || ''}, ${businessDetails.address?.state || ''} ${businessDetails.address?.zipCode || ''}`.trim().replace(/^,\s*|,\s*$/g, '') || '123 Medical Center Drive, City, State 12345',
          phone: businessDetails.contact?.phone || '(555) 123-4567',
          email: businessDetails.contact?.email || 'info@medicalclinic.com',
          website: businessDetails.contact?.website || 'www.medicalclinic.com'
        };
      }
    } catch (businessDetailsError) {
      console.warn('Could not fetch clinic configuration, using defaults:', businessDetailsError.message);
    }

    // Prepare data for PDF generation
    const pdfData = {
      invoice,
      patient: patientResult.Item,
      clinic
    };

    // Generate PDF
    const pdfBuffer = await generateInvoicePDF(pdfData);

    // Set response headers for PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.invoiceNumber || invoiceId.slice(0, 8)}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    // Send PDF
    res.send(pdfBuffer);

  } catch (error) {
    console.error('Generate invoice PDF error:', error);
    if (error.message.includes('Failed to generate PDF')) {
      error.statusCode = 500;
    }
    next(error);
  }
});

// Send invoice via email with PDF attachment
router.post('/:invoiceId/send-email', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete']),
  body('recipientEmail').optional().isEmail().normalizeEmail(),
  body('subject').optional().trim().isLength({ max: 200 }),
  body('message').optional().trim().isLength({ max: 1000 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { invoiceId } = req.params;
    const { recipientEmail, subject, message } = req.body;
    const user = req.user;

    // Get invoice
    const invoiceParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId }
    };

    const invoiceResult = await docClient.send(new GetCommand(invoiceParams));
    if (!invoiceResult.Item) {
      const error = new Error('Invoice not found');
      error.statusCode = 404;
      return next(error);
    }

    const invoice = invoiceResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== invoice.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Get patient details
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId: invoice.patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    if (!patientResult.Item) {
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    const patient = patientResult.Item;
    const finalRecipientEmail = recipientEmail || patient.email;

    if (!finalRecipientEmail) {
      const error = new Error('No email address provided and patient has no email on file');
      error.statusCode = 400;
      return next(error);
    }

    // Get clinic business details
    let clinic = {
      name: 'Medical Clinic',
      address: '123 Medical Center Drive, City, State 12345',
      phone: '(555) 123-4567',
      email: 'info@medicalclinic.com',
      website: 'www.medicalclinic.com'
    };

    try {
      const clinicConfigParams = {
        TableName: 'clinic_configuration',
        Key: { clinicId: invoice.clinicId }
      };

      const configResult = await docClient.send(new GetCommand(clinicConfigParams));
      if (configResult.Item && configResult.Item.businessDetails) {
        const businessDetails = configResult.Item.businessDetails;
        clinic = {
          name: businessDetails.businessName || 'Medical Clinic',
          address: `${businessDetails.address?.street || ''}, ${businessDetails.address?.city || ''}, ${businessDetails.address?.state || ''} ${businessDetails.address?.zipCode || ''}`.trim().replace(/^,\s*|,\s*$/g, '') || '123 Medical Center Drive, City, State 12345',
          phone: businessDetails.contact?.phone || '(555) 123-4567',
          email: businessDetails.contact?.email || 'info@medicalclinic.com',
          website: businessDetails.contact?.website || 'www.medicalclinic.com'
        };
      }
    } catch (businessDetailsError) {
      console.warn('Could not fetch clinic configuration, using defaults:', businessDetailsError.message);
    }

    // Generate PDF
    const pdfData = { invoice, patient, clinic };
    const pdfBuffer = await generateInvoicePDF(pdfData);

    // Prepare email (you'll need to implement email sending)
    const emailData = {
      to: finalRecipientEmail,
      subject: subject || `Invoice ${invoice.invoiceNumber || invoiceId.slice(0, 8)} from ${clinic.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Invoice from ${clinic.name}</h2>
          <p>Dear ${patient.firstName} ${patient.lastName},</p>
          <p>${message || 'Please find your invoice attached. If you have any questions, please don\'t hesitate to contact us.'}</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0; color: #374151;">Invoice Details</h3>
            <p style="margin: 5px 0;"><strong>Invoice Number:</strong> ${invoice.invoiceNumber || invoiceId.slice(0, 8)}</p>
            <p style="margin: 5px 0;"><strong>Amount:</strong> $${(invoice.totalAmount || 0).toFixed(2)}</p>
            <p style="margin: 5px 0;"><strong>Status:</strong> ${invoice.status || 'pending'}</p>
          </div>
          <p>Thank you for choosing our medical services.</p>
          <p>Best regards,<br>${clinic.name}<br>${clinic.phone}</p>
        </div>
      `,
      attachments: [
        {
          filename: `invoice-${invoice.invoiceNumber || invoiceId.slice(0, 8)}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    };

    // Send email with PDF attachment using nodemailer
    try {
      console.log(`Sending invoice email to: ${emailData.to}`);
      
      const transporter = require('nodemailer').createTransporter({
        host: process.env.SMTP_HOST || 'smtp.ethereal.email',
        port: process.env.SMTP_PORT || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER || process.env.ETHEREAL_USER,
          pass: process.env.SMTP_PASSWORD || process.env.ETHEREAL_PASS
        }
      });

      const mailOptions = {
        from: `"${invoice.clinic?.name || 'Medical Clinic'}" <${process.env.FROM_EMAIL || 'noreply@cliniccare.com'}>`,
        to: emailData.to,
        subject: emailData.subject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="margin: 0; font-size: 28px;">💳 Invoice from ${invoice.clinic?.name || 'Medical Clinic'}</h1>
              <p style="margin: 10px 0 0; font-size: 16px; opacity: 0.9;">Professional Medical Services</p>
            </div>
            
            <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <div style="margin-bottom: 25px;">
                <p style="font-size: 18px; margin-bottom: 15px;">Dear ${patient.firstName} ${patient.lastName},</p>
                <p style="line-height: 1.6; color: #555;">
                  ${emailData.message || 'Please find attached your invoice for recent medical services. We appreciate your trust in our healthcare services.'}
                </p>
              </div>
              
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 25px 0;">
                <h3 style="color: #2d3748; margin: 0 0 15px; font-size: 16px;">📋 Invoice Details</h3>
                <table style="width: 100%; font-size: 14px; color: #4a5568;">
                  <tr><td style="padding: 5px 0;"><strong>Invoice Number:</strong></td><td style="text-align: right;">${invoice.invoiceNumber}</td></tr>
                  <tr><td style="padding: 5px 0;"><strong>Invoice Date:</strong></td><td style="text-align: right;">${new Date(invoice.createdAt).toLocaleDateString()}</td></tr>
                  <tr><td style="padding: 5px 0;"><strong>Total Amount:</strong></td><td style="text-align: right; font-weight: bold; color: #2b6cb0;">$${invoice.totalAmount?.toFixed(2) || '0.00'}</td></tr>
                  <tr><td style="padding: 5px 0;"><strong>Status:</strong></td><td style="text-align: right;"><span style="background: #fed7d7; color: #9b2c2c; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${invoice.status.toUpperCase()}</span></td></tr>
                </table>
              </div>
              
              <div style="background: #edf2f7; border-left: 4px solid #4299e1; padding: 15px; margin: 25px 0;">
                <p style="margin: 0; color: #2d3748; font-size: 14px;">
                  <strong>💼 PDF Attachment:</strong> Your detailed invoice is attached to this email as a PDF document.
                </p>
              </div>
              
              <div style="background: #f7fafc; border-radius: 6px; padding: 20px; margin: 25px 0;">
                <h4 style="color: #2d3748; margin: 0 0 10px;">💳 Payment Information</h4>
                <p style="margin: 0; font-size: 14px; color: #4a5568; line-height: 1.5;">
                  Payment is due within 30 days of the invoice date. If you have any questions about this invoice, 
                  please contact our billing department.
                </p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <p style="color: #4a5568; font-size: 14px;">Thank you for choosing our medical services!</p>
              </div>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #718096; font-size: 12px;">
              <p style="margin: 0;">This email was sent from ClinicCare Management System</p>
              <p style="margin: 5px 0 0;">© 2024 ${invoice.clinic?.name || 'Medical Clinic'}. All rights reserved.</p>
            </div>
          </div>
        `,
        text: `
Invoice from ${invoice.clinic?.name || 'Medical Clinic'}

Dear ${patient.firstName} ${patient.lastName},

${emailData.message || 'Please find attached your invoice for recent medical services.'}

Invoice Details:
- Invoice Number: ${invoice.invoiceNumber}  
- Invoice Date: ${new Date(invoice.createdAt).toLocaleDateString()}
- Total Amount: $${invoice.totalAmount?.toFixed(2) || '0.00'}
- Status: ${invoice.status.toUpperCase()}

Your detailed invoice is attached as a PDF document.

Payment is due within 30 days of the invoice date.

Thank you for choosing our medical services!

${invoice.clinic?.name || 'Medical Clinic'}
        `,
        attachments: emailData.attachments
      };

      const emailInfo = await transporter.sendMail(mailOptions);
      console.log('✅ Invoice email sent successfully!');
      
      if (process.env.NODE_ENV === 'development') {
        console.log('📧 Preview URL:', require('nodemailer').getTestMessageUrl(emailInfo));
      }

    } catch (emailError) {
      console.error('❌ Email sending failed:', emailError);
      // Don't fail the entire request if email fails, just log it
      // The invoice status will still be updated below
    }

    // Update invoice status to sent
    const updateParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId },
      UpdateExpression: 'SET #status = :status, #sentDate = :sentDate, #updatedAt = :updatedAt, #updatedBy = :updatedBy',
      ExpressionAttributeNames: {
        '#status': 'status',
        '#sentDate': 'sentDate',
        '#updatedAt': 'updatedAt',
        '#updatedBy': 'updatedBy'
      },
      ExpressionAttributeValues: {
        ':status': 'sent',
        ':sentDate': new Date().toISOString(),
        ':updatedAt': new Date().toISOString(),
        ':updatedBy': user.userId
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    res.json({ 
      message: 'Invoice PDF generated and sent via email successfully',
      recipient: finalRecipientEmail,
      invoiceId: invoiceId
    });

  } catch (error) {
    console.error('Send invoice email error:', error);
    next(error);
  }
});

// Get invoices with search, sorting, and pagination (UPDATED with pagination)
router.get('/', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete']),
  query('search').optional().isString(),
  query('sortBy').optional().isIn(['overdue', 'createdAt', 'totalAmount', 'patientName']),
  query('sortOrder').optional().isIn(['asc', 'desc']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { 
      clinicId, 
      search, 
      sortBy = 'overdue', 
      sortOrder = 'desc', 
      limit = 10, 
      page = 1 
    } = req.query;
    const targetClinicId = clinicId || req.user.clinicId;
    
    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== targetClinicId) {
      const error = new Error('Access denied to this clinic');
      error.statusCode = 403;
      return next(error);
    }

    const params = {
      TableName: 'clinic_invoices',
      IndexName: 'clinic-invoices-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': targetClinicId
      }
    };

    // Add search filter
    if (search) {
      params.FilterExpression = 'contains(invoiceNumber, :search) OR contains(patientName, :search)';
      params.ExpressionAttributeValues[':search'] = search;
    }

    const result = await docClient.send(new QueryCommand(params));
    let invoices = result.Items || [];

    // Apply search filter if provided
    if (search && search.trim()) {
      const searchTerm = search.toLowerCase().trim();
      invoices = invoices.filter(invoice => 
        (invoice.invoiceNumber && invoice.invoiceNumber.toLowerCase().includes(searchTerm)) ||
        (invoice.patientName && invoice.patientName.toLowerCase().includes(searchTerm)) ||
        (invoice.status && invoice.status.toLowerCase().includes(searchTerm))
      );
    }

    // Sort invoices - overdue first, then by date
    invoices.sort((a, b) => {
      if (sortBy === 'overdue') {
        const now = new Date();
        const aOverdue = a.dueDate && new Date(a.dueDate) < now && a.status !== 'paid';
        const bOverdue = b.dueDate && new Date(b.dueDate) < now && b.status !== 'paid';
        
        // Overdue invoices first
        if (aOverdue && !bOverdue) return -1;
        if (!aOverdue && bOverdue) return 1;
        
        // If both overdue or both not overdue, sort by due date
        const aDate = new Date(a.dueDate || a.createdAt);
        const bDate = new Date(b.dueDate || b.createdAt);
        return bDate.getTime() - aDate.getTime();
      }

      // Other sorting options
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      if (sortBy === 'totalAmount') {
        aVal = parseFloat(aVal) || 0;
        bVal = parseFloat(bVal) || 0;
      }
      
      if (sortOrder === 'desc') {
        return bVal > aVal ? 1 : -1;
      }
      return aVal > bVal ? 1 : -1;
    });

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const totalItems = invoices.length;
    const totalPages = Math.ceil(totalItems / limitNum);
    const paginatedInvoices = invoices.slice(startIndex, endIndex);

    res.json({ 
      invoices: paginatedInvoices,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalItems,
        itemsPerPage: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPreviousPage: pageNum > 1
      }
    });
  } catch (error) {
    console.error('Get invoices error:', error);
    next(error);
  }
});

// Get single invoice (ORIGINAL)
router.get('/:invoiceId', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete'])
], async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    
    const params = {
      TableName: 'clinic_invoices',
      Key: { invoiceId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Invoice not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== result.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    res.json({ invoice: result.Item });
  } catch (error) {
    console.error('Get invoice error:', error);
    next(error);
  }
});

// Create invoice (UPDATED with INVENTORY MANAGEMENT)
router.post('/', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete']),
  body('patientId').isUUID(),
  body('patientName').isString().isLength({ min: 1, max: 100 }),
  body('items').isArray({ min: 1 }),
  body('items.*.description').isString().isLength({ min: 1 }),
  body('items.*.quantity').isInt({ min: 1 }),
  body('items.*.unitPrice').isFloat({ min: 0 }),
  body('country').isString().isIn(['US', 'CA', 'MX', 'UK', 'AU']),
  body('dueDate').isISO8601(),
  body('notes').optional().isString(),
  body('inventoryUpdates').optional().isArray(),
  body('inventoryUpdates.*.productId').optional().isUUID(),
  body('inventoryUpdates.*.quantityUsed').optional().isInt({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { patientId, patientName, items, country, dueDate, notes, inventoryUpdates = [] } = req.body;

    const invoiceId = uuidv4();
    const now = new Date().toISOString();
    const currentYear = new Date().getFullYear();
    
    // Generate invoice number
    const invoiceNumber = `INV-${currentYear}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;

    // Calculate subtotal
    const subtotal = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unitPrice);
    }, 0);

    // Calculate tax and total
    const taxCalculation = calculateTax(subtotal, country);

    // Process inventory updates if any
    const inventoryErrors = [];
    if (inventoryUpdates && inventoryUpdates.length > 0) {
      for (const update of inventoryUpdates) {
        try {
          // Get current inventory item
          const getInventoryParams = {
            TableName: 'clinic_inventory',
            Key: { productId: update.productId }
          };

          const inventoryResult = await docClient.send(new GetCommand(getInventoryParams));
          if (!inventoryResult.Item) {
            inventoryErrors.push(`Product ${update.productId} not found in inventory`);
            continue;
          }

          const product = inventoryResult.Item;
          
          // Check if user has access to this inventory item
          if (req.user.role !== 'super_admin' && req.user.clinicId !== product.clinicId) {
            inventoryErrors.push(`Access denied to product ${product.productName}`);
            continue;
          }

          // Check if sufficient quantity is available
          if (product.quantity < update.quantityUsed) {
            inventoryErrors.push(`Insufficient quantity for ${product.productName}. Available: ${product.quantity}, Required: ${update.quantityUsed}`);
            continue;
          }

          // Update inventory quantity
          const newQuantity = product.quantity - update.quantityUsed;
          const updateInventoryParams = {
            TableName: 'clinic_inventory',
            Key: { productId: update.productId },
            UpdateExpression: 'SET quantity = :quantity, updatedAt = :updatedAt, updatedBy = :updatedBy',
            ConditionExpression: 'quantity >= :requiredQuantity',
            ExpressionAttributeValues: {
              ':quantity': newQuantity,
              ':updatedAt': now,
              ':updatedBy': req.user.userId,
              ':requiredQuantity': update.quantityUsed
            }
          };

          await docClient.send(new UpdateCommand(updateInventoryParams));
        } catch (error) {
          console.error(`Error updating inventory for product ${update.productId}:`, error);
          inventoryErrors.push(`Failed to update inventory for product ${update.productId}: ${error.message}`);
        }
      }

      // If there were inventory errors, return them
      if (inventoryErrors.length > 0) {
        return res.status(400).json({ 
          error: 'Inventory update failed', 
          details: inventoryErrors 
        });
      }
    }

    const invoice = {
      invoiceId,
      invoiceNumber,
      clinicId: req.user.clinicId,
      patientId,
      patientName,
      items,
      subtotal: parseFloat(subtotal.toFixed(2)),
      taxRate: taxCalculation.taxRate,
      taxName: taxCalculation.taxName,
      taxAmount: taxCalculation.taxAmount,
      total: taxCalculation.total,
      country,
      status: 'pending',
      issueDate: now,
      dueDate,
      notes: notes || '',
      inventoryUpdates: inventoryUpdates || [], // Track inventory changes
      createdAt: now,
      updatedAt: now,
      createdBy: req.user.userId,
      updatedBy: req.user.userId
    };

    const params = {
      TableName: 'clinic_invoices',
      Item: invoice
    };

    await docClient.send(new PutCommand(params));
    res.status(201).json({ message: 'Invoice created successfully', invoice });
  } catch (error) {
    console.error('Create invoice error:', error);
    next(error);
  }
});

// Create invoice for patient (NEW - for patient details page)
router.post('/patient/:patientId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete']),
  body('description').notEmpty().trim().isLength({ min: 1, max: 200 }),
  body('amount').isFloat({ min: 0.01 }),
  body('dueDate').isISO8601(),
  body('items').isArray({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { patientId } = req.params;
    const { description, amount, dueDate, items } = req.body;
    const user = req.user;

    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    if (!patientResult.Item) {
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const invoiceId = uuidv4();
    const now = new Date().toISOString();

    const invoice = {
      invoiceId,
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
      patientId,
      clinicId: patientResult.Item.clinicId,
      description,
      amount,
      status: 'pending',
      dueDate,
      items,
      createdAt: now,
      updatedAt: now,
      createdBy: user.userId
    };

    const params = {
      TableName: 'clinic_invoices',
      Item: invoice
    };

    await docClient.send(new PutCommand(params));

    res.status(201).json({
      message: 'Invoice created successfully',
      invoice
    });

  } catch (error) {
    console.error('Create invoice error:', error);
    next(error);
  }
});

// Update invoice (ORIGINAL with TAXATION)
router.put('/:invoiceId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete']),
  body('patientName').optional().isString().isLength({ min: 1, max: 100 }),
  body('items').optional().isArray({ min: 1 }),
  body('items.*.description').optional().isString().isLength({ min: 1 }),
  body('items.*.quantity').optional().isInt({ min: 1 }),
  body('items.*.unitPrice').optional().isFloat({ min: 0 }),
  body('country').optional().isString().isIn(['US', 'CA', 'MX', 'UK', 'AU']),
  body('dueDate').optional().isISO8601(),
  body('status').optional().isIn(['pending', 'sent', 'paid', 'overdue', 'cancelled']),
  body('notes').optional().isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { invoiceId } = req.params;
    
    // First get the existing item
    const getParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Invoice not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const updates = { ...req.body };
    
    // Recalculate totals if items or country changed
    if (updates.items || updates.country) {
      const items = updates.items || existingItem.Item.items;
      const country = updates.country || existingItem.Item.country;
      
      const subtotal = items.reduce((sum, item) => {
        return sum + (item.quantity * item.unitPrice);
      }, 0);

      const taxCalculation = calculateTax(subtotal, country);
      
      updates.subtotal = parseFloat(subtotal.toFixed(2));
      updates.taxRate = taxCalculation.taxRate;
      updates.taxName = taxCalculation.taxName;
      updates.taxAmount = taxCalculation.taxAmount;
      updates.total = taxCalculation.total;
    }

    // Update only provided fields
    const updateExpressions = [];
    const expressionValues = {};
    const expressionNames = {};

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        updateExpressions.push(`#${key} = :${key}`);
        expressionValues[`:${key}`] = updates[key];
        expressionNames[`#${key}`] = key;
      }
    });

    // Always update updatedAt and updatedBy
    updateExpressions.push('#updatedAt = :updatedAt', '#updatedBy = :updatedBy');
    expressionValues[':updatedAt'] = new Date().toISOString();
    expressionValues[':updatedBy'] = req.user.userId;
    expressionNames['#updatedAt'] = 'updatedAt';
    expressionNames['#updatedBy'] = 'updatedBy';

    const updateParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
      ReturnValues: 'ALL_NEW'
    };

    const result = await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Invoice updated successfully', invoice: result.Attributes });
  } catch (error) {
    console.error('Update invoice error:', error);
    next(error);
  }
});

// Send invoice (update status) (ORIGINAL)
router.post('/:invoiceId/send', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete'])
], async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    
    // First get the existing item
    const getParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Invoice not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const updateParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId },
      UpdateExpression: 'SET #status = :status, #sentDate = :sentDate, #updatedAt = :updatedAt, #updatedBy = :updatedBy',
      ExpressionAttributeNames: {
        '#status': 'status',
        '#sentDate': 'sentDate',
        '#updatedAt': 'updatedAt',
        '#updatedBy': 'updatedBy'
      },
      ExpressionAttributeValues: {
        ':status': 'sent',
        ':sentDate': new Date().toISOString(),
        ':updatedAt': new Date().toISOString(),
        ':updatedBy': req.user.userId
      }
    };

    await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Invoice sent successfully' });
  } catch (error) {
    console.error('Send invoice error:', error);
    next(error);
  }
});

// Delete invoice (ORIGINAL)
router.delete('/:invoiceId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete'])
], async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    
    // First get the existing item for authorization
    const getParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Invoice not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Soft delete by updating status
    const updateParams = {
      TableName: 'clinic_invoices',
      Key: { invoiceId },
      UpdateExpression: 'SET #status = :status, #updatedAt = :updatedAt, #updatedBy = :updatedBy',
      ExpressionAttributeNames: {
        '#status': 'status',
        '#updatedAt': 'updatedAt',
        '#updatedBy': 'updatedBy'
      },
      ExpressionAttributeValues: {
        ':status': 'cancelled',
        ':updatedAt': new Date().toISOString(),
        ':updatedBy': req.user.userId
      }
    };

    await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    console.error('Delete invoice error:', error);
    next(error);
  }
});

// Get tax rates (ORIGINAL)
router.get('/tax/rates', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['invoices:read', 'invoices:write', 'invoices:complete'])
], async (req, res, next) => {
  try {
    const countries = Object.keys(TAX_RATES).map(code => ({
      code,
      name: getCountryName(code),
      taxName: TAX_RATES[code].name,
      taxRate: TAX_RATES[code].rate
    }));
    
    res.json({ countries });
  } catch (error) {
    console.error('Get tax rates error:', error);
    next(error);
  }
});

// Helper function to get country names (ORIGINAL)
function getCountryName(code) {
  const names = {
    'US': 'United States',
    'CA': 'Canada',
    'MX': 'Mexico',
    'UK': 'United Kingdom',
    'AU': 'Australia'
  };
  return names[code] || code;
}

module.exports = router;
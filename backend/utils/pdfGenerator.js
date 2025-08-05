const PDFDocument = require('pdfkit');
const { format } = require('date-fns');

/**
 * Generate PDF invoice document
 * @param {Object} invoiceData - Invoice data including patient, clinic, and line items
 * @param {Object} options - PDF generation options
 * @returns {Promise<Buffer>} - PDF buffer
 */
async function generateInvoicePDF(invoiceData, options = {}) {
  try {
    return new Promise((resolve, reject) => {
      // Create a document
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        bufferPages: true
      });

      // Buffer to collect PDF data
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });
      doc.on('error', reject);

      // Add content to PDF
      addHeader(doc, invoiceData);
      addInvoiceInfo(doc, invoiceData);
      addBillingInfo(doc, invoiceData);
      addLineItems(doc, invoiceData);
      addTotals(doc, invoiceData);
      addFooter(doc, invoiceData);

      // Finalize the PDF
      doc.end();
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error('Failed to generate PDF: ' + error.message);
  }
}

/**
 * Add header with clinic logo and information
 */
function addHeader(doc, invoiceData) {
  const { clinic } = invoiceData;
  
  // Clinic name (large, bold)
  doc.fontSize(24)
     .font('Helvetica-Bold')
     .text(clinic?.name || 'Medical Clinic', 50, 50);

  // Clinic address
  if (clinic?.address) {
    doc.fontSize(10)
       .font('Helvetica')
       .text(clinic.address, 50, 80, { width: 250 });
  }

  // Contact information
  let yPos = 100;
  if (clinic?.phone) {
    doc.text(`Phone: ${clinic.phone}`, 50, yPos);
    yPos += 15;
  }
  if (clinic?.email) {
    doc.text(`Email: ${clinic.email}`, 50, yPos);
    yPos += 15;
  }
  if (clinic?.website) {
    doc.text(`Website: ${clinic.website}`, 50, yPos);
  }

  // Invoice title
  doc.fontSize(28)
     .font('Helvetica-Bold')
     .fillColor('#2563eb')
     .text('INVOICE', 400, 50, { align: 'right' });

  // Reset color
  doc.fillColor('black');
}

/**
 * Add invoice information
 */
function addInvoiceInfo(doc, invoiceData) {
  const { invoice } = invoiceData;
  
  let yPos = 150;
  
  // Invoice number
  doc.fontSize(12)
     .font('Helvetica-Bold')
     .text('Invoice Number:', 400, yPos)
     .font('Helvetica')
     .text(invoice.invoiceNumber || invoice.invoiceId.slice(0, 8), 500, yPos);

  yPos += 20;

  // Invoice date
  doc.font('Helvetica-Bold')
     .text('Invoice Date:', 400, yPos)
     .font('Helvetica')
     .text(format(new Date(invoice.createdAt), 'MMM dd, yyyy'), 500, yPos);

  yPos += 20;

  // Due date
  if (invoice.dueDate) {
    doc.font('Helvetica-Bold')
       .text('Due Date:', 400, yPos)
       .font('Helvetica')
       .text(format(new Date(invoice.dueDate), 'MMM dd, yyyy'), 500, yPos);
    yPos += 20;
  }

  // Status
  const statusColor = getStatusColor(invoice.status);
  doc.font('Helvetica-Bold')
     .text('Status:', 400, yPos)
     .fillColor(statusColor)
     .text(invoice.status.toUpperCase(), 500, yPos);

  // Reset color
  doc.fillColor('black');
}

/**
 * Add billing information (patient details)
 */
function addBillingInfo(doc, invoiceData) {
  const { patient } = invoiceData;
  
  let yPos = 180;
  
  // Bill To section
  doc.fontSize(14)
     .font('Helvetica-Bold')
     .text('Bill To:', 50, yPos);

  yPos += 25;

  // Patient name
  doc.fontSize(12)
     .font('Helvetica-Bold')
     .text(`${patient.firstName} ${patient.lastName}`, 50, yPos);

  yPos += 20;

  // Patient ID
  if (patient.patientId) {
    doc.font('Helvetica')
       .text(`Patient ID: ${patient.patientId.slice(0, 8)}`, 50, yPos);
    yPos += 15;
  }

  // Contact information
  if (patient.email) {
    doc.text(`Email: ${patient.email}`, 50, yPos);
    yPos += 15;
  }

  if (patient.phoneNumber) {
    doc.text(`Phone: ${patient.phoneNumber}`, 50, yPos);
    yPos += 15;
  }

  // Address if available
  if (patient.address) {
    doc.text('Address:', 50, yPos);
    yPos += 15;
    doc.text(patient.address, 50, yPos, { width: 250 });
  }
}

/**
 * Add line items table
 */
function addLineItems(doc, invoiceData) {
  const { invoice } = invoiceData;
  const lineItems = invoice.lineItems || [];
  
  let yPos = 320;
  
  // Table header
  doc.fontSize(12)
     .font('Helvetica-Bold');

  // Header background
  doc.rect(50, yPos - 5, 500, 25)
     .fillAndStroke('#f3f4f6', '#e5e7eb');

  // Header text
  doc.fillColor('black')
     .text('Description', 60, yPos + 5)
     .text('Quantity', 300, yPos + 5)
     .text('Unit Price', 380, yPos + 5)
     .text('Amount', 480, yPos + 5);

  yPos += 30;

  // Line items
  doc.font('Helvetica');
  
  lineItems.forEach((item, index) => {
    // Alternate row background
    if (index % 2 === 1) {
      doc.rect(50, yPos - 5, 500, 25)
         .fill('#f9fafb');
    }

    doc.fillColor('black')
       .text(item.description || 'Service', 60, yPos, { width: 230 })
       .text(item.quantity?.toString() || '1', 300, yPos)
       .text(`$${(item.unitPrice || 0).toFixed(2)}`, 380, yPos)
       .text(`$${(item.amount || 0).toFixed(2)}`, 480, yPos);

    yPos += 25;

    // Add new page if needed
    if (yPos > 700) {
      doc.addPage();
      yPos = 50;
    }
  });

  return yPos;
}

/**
 * Add totals section
 */
function addTotals(doc, invoiceData) {
  const { invoice } = invoiceData;
  
  let yPos = doc.y + 30;
  
  // Ensure we're not too close to bottom
  if (yPos > 650) {
    doc.addPage();
    yPos = 50;
  }

  const rightAlign = 400;
  const valueAlign = 500;

  // Subtotal
  doc.fontSize(12)
     .font('Helvetica')
     .text('Subtotal:', rightAlign, yPos)
     .text(`$${(invoice.subtotal || 0).toFixed(2)}`, valueAlign, yPos);

  yPos += 20;

  // Tax
  if (invoice.taxAmount && invoice.taxAmount > 0) {
    doc.text(`${invoice.taxName || 'Tax'} (${((invoice.taxRate || 0) * 100).toFixed(1)}%):`, rightAlign, yPos)
       .text(`$${invoice.taxAmount.toFixed(2)}`, valueAlign, yPos);
    yPos += 20;
  }

  // Discount
  if (invoice.discountAmount && invoice.discountAmount > 0) {
    doc.fillColor('#16a34a')
       .text('Discount:', rightAlign, yPos)
       .text(`-$${invoice.discountAmount.toFixed(2)}`, valueAlign, yPos);
    yPos += 20;
  }

  // Total line
  doc.strokeColor('#000000')
     .lineWidth(1)
     .moveTo(rightAlign, yPos)
     .lineTo(550, yPos)
     .stroke();

  yPos += 15;

  // Total amount
  doc.fillColor('black')
     .fontSize(16)
     .font('Helvetica-Bold')
     .text('Total:', rightAlign, yPos)
     .text(`$${(invoice.totalAmount || 0).toFixed(2)}`, valueAlign, yPos);

  yPos += 30;

  // Amount paid
  if (invoice.amountPaid && invoice.amountPaid > 0) {
    doc.fontSize(12)
       .fillColor('#16a34a')
       .text('Amount Paid:', rightAlign, yPos)
       .text(`$${invoice.amountPaid.toFixed(2)}`, valueAlign, yPos);
    yPos += 15;
  }

  // Balance due
  const balanceDue = (invoice.totalAmount || 0) - (invoice.amountPaid || 0);
  if (balanceDue > 0) {
    doc.fillColor('#dc2626')
       .font('Helvetica-Bold')
       .text('Balance Due:', rightAlign, yPos)
       .text(`$${balanceDue.toFixed(2)}`, valueAlign, yPos);
  }

  // Reset color
  doc.fillColor('black');
}

/**
 * Add footer with notes and payment terms
 */
function addFooter(doc, invoiceData) {
  const { invoice, clinic } = invoiceData;
  
  let yPos = doc.y + 50;
  
  // Add new page if needed
  if (yPos > 650) {
    doc.addPage();
    yPos = 50;
  }

  // Notes section
  if (invoice.notes) {
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .text('Notes:', 50, yPos);
    
    yPos += 20;
    
    doc.font('Helvetica')
       .text(invoice.notes, 50, yPos, { width: 500 });
    
    yPos += 40;
  }

  // Payment terms
  doc.fontSize(10)
     .font('Helvetica')
     .fillColor('#6b7280')
     .text('Payment Terms: Payment is due within 30 days of invoice date.', 50, yPos);

  yPos += 15;

  // Thank you message
  doc.text('Thank you for choosing our medical services!', 50, yPos);

  // Footer line
  yPos = 750;
  doc.strokeColor('#e5e7eb')
     .lineWidth(1)
     .moveTo(50, yPos)
     .lineTo(550, yPos)
     .stroke();

  // Generated timestamp
  doc.fontSize(8)
     .fillColor('#9ca3af')
     .text(`Generated on ${format(new Date(), 'MMM dd, yyyy HH:mm')}`, 50, yPos + 10)
     .text('Clinic Management System', 400, yPos + 10, { align: 'right' });
}

/**
 * Get status color for display
 */
function getStatusColor(status) {
  switch (status?.toLowerCase()) {
    case 'paid':
      return '#16a34a'; // green
    case 'overdue':
      return '#dc2626'; // red
    case 'pending':
      return '#f59e0b'; // amber
    case 'draft':
      return '#6b7280'; // gray
    default:
      return '#000000'; // black
  }
}

module.exports = {
  generateInvoicePDF
};
const { DynamoDBClient, CreateTableCommand } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');

// Configure AWS SDK v3
const dynamoDBClient = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  }
});

const docClient = DynamoDBDocumentClient.from(dynamoDBClient);

// Table schemas for clinic management system
const tableSchemas = {
  Users: {
    TableName: 'clinic_users',
    KeySchema: [
      { AttributeName: 'userId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'email', AttributeType: 'S' },
      { AttributeName: 'role', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'email-index',
        KeySchema: [
          { AttributeName: 'email', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'role-index',
        KeySchema: [
          { AttributeName: 'role', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-users-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  Patients: {
    TableName: 'clinic_patients',
    KeySchema: [
      { AttributeName: 'patientId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'email', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'clinic-patients-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'patient-email-index',
        KeySchema: [
          { AttributeName: 'email', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  Appointments: {
    TableName: 'clinic_appointments',
    KeySchema: [
      { AttributeName: 'appointmentId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'appointmentId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'staffId', AttributeType: 'S' },
      { AttributeName: 'appointmentDate', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'clinic-appointments-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'appointmentDate', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'patient-appointments-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'appointmentDate', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'staff-appointments-index',
        KeySchema: [
          { AttributeName: 'staffId', KeyType: 'HASH' },
          { AttributeName: 'appointmentDate', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  Inventory: {
    TableName: 'clinic_inventory',
    KeySchema: [
      { AttributeName: 'productId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'productId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'clinic-inventory-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  Invoices: {
    TableName: 'clinic_invoices',
    KeySchema: [
      { AttributeName: 'invoiceId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'invoiceId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'clinic-invoices-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'patient-invoices-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  Payments: {
    TableName: 'clinic_payments',
    KeySchema: [
      { AttributeName: 'paymentId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'paymentId', AttributeType: 'S' },
      { AttributeName: 'invoiceId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'invoice-payments-index',
        KeySchema: [
          { AttributeName: 'invoiceId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-payments-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  Expenses: {
    TableName: 'clinic_expenses',
    KeySchema: [
      { AttributeName: 'expenseId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'expenseId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'clinic-expenses-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  StaffAvailability: {
    TableName: 'clinic_staff_availability',
    KeySchema: [
      { AttributeName: 'availabilityId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'availabilityId', AttributeType: 'S' },
      { AttributeName: 'staffId', AttributeType: 'S' },
      { AttributeName: 'date', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'staff-availability-index',
        KeySchema: [
          { AttributeName: 'staffId', KeyType: 'HASH' },
          { AttributeName: 'date', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-staff-availability-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'date', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  PatientMedicalRecords: {
    TableName: 'clinic_patient_medical_records',
    KeySchema: [
      { AttributeName: 'recordId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'recordId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'patient-medical-records-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-medical-records-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  PatientTreatmentNotes: {
    TableName: 'clinic_patient_treatment_notes',
    KeySchema: [
      { AttributeName: 'noteId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'noteId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'appointmentId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'patient-treatment-notes-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'appointment-treatment-notes-index',
        KeySchema: [
          { AttributeName: 'appointmentId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-treatment-notes-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  PatientFiles: {
    TableName: 'clinic_patient_files',
    KeySchema: [
      { AttributeName: 'fileId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'fileId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'uploadedAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'patient-files-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'uploadedAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-files-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'uploadedAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  PatientCommunications: {
    TableName: 'clinic_patient_communications',
    KeySchema: [
      { AttributeName: 'communicationId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'communicationId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'patient-communications-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-communications-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  PatientRecalls: {
    TableName: 'clinic_patient_recalls',
    KeySchema: [
      { AttributeName: 'recallId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'recallId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'dueDate', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'patient-recalls-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'dueDate', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-recalls-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'dueDate', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  PatientCases: {
    TableName: 'clinic_patient_cases',
    KeySchema: [
      { AttributeName: 'caseId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'caseId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'patient-cases-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-cases-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  Alerts: {
    TableName: 'clinic_alerts',
    KeySchema: [
      { AttributeName: 'alertId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'alertId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'clinic-alerts-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  AuditLogs: {
    TableName: 'clinic_audit_logs',
    KeySchema: [
      { AttributeName: 'logId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'logId', AttributeType: 'S' },
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'timestamp', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'user-audit-logs-index',
        KeySchema: [
          { AttributeName: 'userId', KeyType: 'HASH' },
          { AttributeName: 'timestamp', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  SOAPTemplates: {
    TableName: 'clinic_soap_templates',
    KeySchema: [
      { AttributeName: 'templateId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'templateId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'createdBy', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'clinic-soap-templates-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'user-soap-templates-index',
        KeySchema: [
          { AttributeName: 'createdBy', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  SOAPNotes: {
    TableName: 'clinic_soap_notes',
    KeySchema: [
      { AttributeName: 'noteId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'noteId', AttributeType: 'S' },
      { AttributeName: 'patientId', AttributeType: 'S' },
      { AttributeName: 'appointmentId', AttributeType: 'S' },
      { AttributeName: 'clinicId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'patient-soap-notes-index',
        KeySchema: [
          { AttributeName: 'patientId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'appointment-soap-notes-index',
        KeySchema: [
          { AttributeName: 'appointmentId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'clinic-soap-notes-index',
        KeySchema: [
          { AttributeName: 'clinicId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },

  ClinicConfiguration: {
    TableName: 'clinic_configuration',
    KeySchema: [
      { AttributeName: 'clinicId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'clinicId', AttributeType: 'S' }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  }
};

// Function to create all tables
const createTables = async () => {
  try {
    for (const [tableName, schema] of Object.entries(tableSchemas)) {
      try {
        const command = new CreateTableCommand(schema);
        const result = await dynamoDBClient.send(command);
        console.log(`Table ${schema.TableName} created successfully:`, result.TableDescription.TableName);
      } catch (error) {
        if (error.name === 'ResourceInUseException') {
          console.log(`Table ${schema.TableName} already exists`);
        } else {
          console.error(`Error creating table ${schema.TableName}:`, error);
        }
      }
    }
  } catch (error) {
    console.error('Error creating tables:', error);
  }
};

module.exports = {
  dynamoDBClient,
  docClient,
  createTables,
  tableSchemas
};
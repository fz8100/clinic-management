require('dotenv').config();
const { docClient } = require('../config/database');
const { PutCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

// Professional SOAP Templates for Different Medical Departments
const professionalTemplates = [
  {
    templateName: "General Medicine & Family Practice",
    description: "Comprehensive SOAP template for general medicine and family practice consultations",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "What brings you in today?"
          },
          {
            id: "history-present-illness",
            label: "History of Present Illness (HPI)",
            type: "long-answer",
            required: true,
            placeholder: "Onset, location, duration, character, aggravating/relieving factors, timing, severity"
          },
          {
            id: "review-systems",
            label: "Review of Systems",
            type: "multiple-choice",
            required: true,
            options: [
              "Constitutional (fever, weight loss, fatigue)",
              "HEENT (headache, vision changes, hearing loss)",
              "Cardiovascular (chest pain, palpitations, SOB)",
              "Respiratory (cough, SOB, wheezing)",
              "GI (nausea, vomiting, diarrhea, constipation)",
              "GU (dysuria, frequency, hematuria)",
              "Musculoskeletal (joint pain, stiffness)",
              "Neurological (weakness, numbness, dizziness)",
              "Psychiatric (depression, anxiety, sleep issues)",
              "Endocrine (heat/cold intolerance, polyuria)",
              "Dermatologic (rash, lesions, itching)"
            ]
          },
          {
            id: "past-medical-history",
            label: "Past Medical History",
            type: "long-answer",
            required: true,
            placeholder: "Previous diagnoses, surgeries, hospitalizations"
          },
          {
            id: "medications",
            label: "Current Medications",
            type: "long-answer",
            required: true,
            placeholder: "Including dose, frequency, and duration"
          },
          {
            id: "allergies",
            label: "Allergies",
            type: "short-answer",
            required: true,
            placeholder: "Drug allergies and reactions (NKDA if none)"
          },
          {
            id: "social-history",
            label: "Social History",
            type: "long-answer",
            required: true,
            placeholder: "Tobacco, alcohol, drugs, occupation, travel"
          },
          {
            id: "family-history",
            label: "Family History",
            type: "long-answer",
            required: true,
            placeholder: "Relevant family medical conditions"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: true,
            placeholder: "BP, HR, RR, Temp, O2 Sat, Weight, Height"
          },
          {
            id: "general-appearance",
            label: "General Appearance",
            type: "short-answer",
            required: true,
            placeholder: "Alert, oriented, well-appearing, distressed, etc."
          },
          {
            id: "physical-exam",
            label: "Physical Examination",
            type: "long-answer",
            required: true,
            placeholder: "Systematic examination findings by system"
          },
          {
            id: "laboratory-results",
            label: "Laboratory/Diagnostic Results",
            type: "long-answer",
            required: false,
            placeholder: "Recent lab work, imaging, or other diagnostic tests"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Most likely diagnosis with ICD-10 code if known"
          },
          {
            id: "differential-diagnosis",
            label: "Differential Diagnosis",
            type: "long-answer",
            required: true,
            placeholder: "Other possible diagnoses to consider"
          },
          {
            id: "clinical-impression",
            label: "Clinical Impression",
            type: "long-answer",
            required: true,
            placeholder: "Provider's assessment of patient's condition"
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "treatment-plan",
            label: "Treatment Plan",
            type: "long-answer",
            required: true,
            placeholder: "Medications, procedures, therapies"
          },
          {
            id: "diagnostic-plan",
            label: "Diagnostic Plan",
            type: "long-answer",
            required: false,
            placeholder: "Additional tests or studies needed"
          },
          {
            id: "patient-education",
            label: "Patient Education",
            type: "long-answer",
            required: true,
            placeholder: "Education provided to patient"
          },
          {
            id: "follow-up",
            label: "Follow-up Instructions",
            type: "short-answer",
            required: true,
            placeholder: "When to return, warning signs, next appointment"
          }
        ]
      }
    }
  },
  {
    templateName: "Orthopedic Consultation",
    description: "Specialized SOAP template for orthopedic and musculoskeletal conditions",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Primary musculoskeletal complaint"
          },
          {
            id: "pain-location",
            label: "Pain Location & Radiation",
            type: "short-answer",
            required: true,
            placeholder: "Specific anatomical location and any radiation"
          },
          {
            id: "pain-scale",
            label: "Pain Scale (0-10)",
            type: "pain-scale",
            required: true,
            min: 0,
            max: 10
          },
          {
            id: "mechanism-injury",
            label: "Mechanism of Injury",
            type: "long-answer",
            required: true,
            placeholder: "How did the injury occur? When?"
          },
          {
            id: "functional-limitations",
            label: "Functional Limitations",
            type: "multiple-choice",
            required: true,
            options: [
              "Walking/Ambulation",
              "Lifting/Carrying",
              "Reaching overhead",
              "Bending/Stooping",
              "Sitting tolerance",
              "Standing tolerance",
              "Sleep disturbance",
              "Work limitations",
              "Sports/Recreation limitations"
            ]
          },
          {
            id: "aggravating-factors",
            label: "Aggravating Factors",
            type: "short-answer",
            required: true,
            placeholder: "Activities or positions that worsen symptoms"
          },
          {
            id: "relieving-factors",
            label: "Relieving Factors",
            type: "short-answer",
            required: true,
            placeholder: "Activities, positions, or treatments that help"
          },
          {
            id: "previous-treatments",
            label: "Previous Treatments",
            type: "long-answer",
            required: false,
            placeholder: "PT, injections, medications, surgery tried"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: true,
            placeholder: "BP, HR, RR, Temp, Weight"
          },
          {
            id: "inspection",
            label: "Inspection",
            type: "long-answer",
            required: true,
            placeholder: "Alignment, deformity, swelling, bruising, scars"
          },
          {
            id: "palpation",
            label: "Palpation",
            type: "long-answer",
            required: true,
            placeholder: "Tenderness, masses, temperature, pulses"
          },
          {
            id: "range-of-motion",
            label: "Range of Motion",
            type: "long-answer",
            required: true,
            placeholder: "Active and passive ROM measurements"
          },
          {
            id: "strength-testing",
            label: "Muscle Strength Testing",
            type: "long-answer",
            required: true,
            placeholder: "Manual muscle testing (0-5 scale)"
          },
          {
            id: "special-tests",
            label: "Special Tests",
            type: "long-answer",
            required: false,
            placeholder: "Joint-specific provocative tests"
          },
          {
            id: "neurological-exam",
            label: "Neurological Examination",
            type: "long-answer",
            required: false,
            placeholder: "Reflexes, sensation, motor function"
          },
          {
            id: "imaging-results",
            label: "Imaging Results",
            type: "long-answer",
            required: false,
            placeholder: "X-ray, MRI, CT findings"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Primary musculoskeletal diagnosis"
          },
          {
            id: "functional-status",
            label: "Functional Status",
            type: "dropdown",
            required: false,
            options: [
              "Independent with all activities",
              "Minimal functional limitations",
              "Moderate functional limitations",
              "Significant functional limitations",
              "Dependent for most activities"
            ]
          },
          {
            id: "prognosis",
            label: "Prognosis",
            type: "dropdown",
            required: false,
            options: [
              "Excellent - Full recovery expected",
              "Good - Near full recovery expected",
              "Fair - Partial recovery expected",
              "Poor - Limited recovery expected",
              "Guarded - Uncertain outcome"
            ]
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "treatment-plan",
            label: "Treatment Plan",
            type: "multiple-choice",
            required: true,
            options: [
              "Conservative management",
              "Physical therapy referral",
              "Occupational therapy referral",
              "Injection therapy",
              "Surgical consultation",
              "Bracing/Orthotics",
              "Activity modification",
              "Weight bearing restrictions"
            ]
          },
          {
            id: "medications",
            label: "Medications",
            type: "long-answer",
            required: false,
            placeholder: "NSAIDs, analgesics, muscle relaxants, etc."
          },
          {
            id: "activity-restrictions",
            label: "Activity Restrictions",
            type: "long-answer",
            required: false,
            placeholder: "Work, sport, or activity limitations"
          },
          {
            id: "follow-up",
            label: "Follow-up",
            type: "short-answer",
            required: true,
            placeholder: "Return visit timeline and criteria"
          }
        ]
      }
    },
    bodyChartConfig: {
      enabled: true,
      allowedViews: ['front-male', 'back-male', 'front-female', 'back-female'],
      markerTypes: [
        { id: 'pain', label: 'Pain', color: '#ef4444', icon: '⚡' },
        { id: 'stiffness', label: 'Stiffness', color: '#f59e0b', icon: '🔒' },
        { id: 'swelling', label: 'Swelling', color: '#3b82f6', icon: '💧' },
        { id: 'weakness', label: 'Weakness', color: '#8b5cf6', icon: '💪' }
      ]
    }
  },
  {
    templateName: "Cardiology Assessment",
    description: "Comprehensive SOAP template for cardiovascular conditions and cardiac consultations",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Primary cardiac concern"
          },
          {
            id: "chest-pain-characteristics",
            label: "Chest Pain Characteristics",
            type: "multiple-choice",
            required: true,
            options: [
              "Substernal/Retrosternal",
              "Left-sided",
              "Right-sided",
              "Crushing/Pressure",
              "Sharp/Stabbing",
              "Burning",
              "Radiates to arm/jaw/back",
              "Positional",
              "Exertional",
              "At rest"
            ]
          },
          {
            id: "shortness-of-breath",
            label: "Shortness of Breath",
            type: "dropdown",
            required: false,
            options: [
              "None",
              "With exertion only",
              "At rest",
              "Orthopnea",
              "Paroxysmal nocturnal dyspnea",
              "Progressive over weeks/months"
            ]
          },
          {
            id: "palpitations",
            label: "Palpitations",
            type: "short-answer",
            required: false,
            placeholder: "Frequency, duration, triggers, associated symptoms"
          },
          {
            id: "syncope-presyncope",
            label: "Syncope/Presyncope",
            type: "long-answer",
            required: false,
            placeholder: "Episodes of fainting or near-fainting"
          },
          {
            id: "exercise-tolerance",
            label: "Exercise Tolerance",
            type: "short-answer",
            required: true,
            placeholder: "Functional capacity - blocks walked, stairs climbed"
          },
          {
            id: "cardiac-risk-factors",
            label: "Cardiac Risk Factors",
            type: "multiple-choice",
            required: true,
            options: [
              "Hypertension",
              "Diabetes mellitus",
              "Hyperlipidemia",
              "Smoking (current/former)",
              "Family history of CAD",
              "Obesity",
              "Sedentary lifestyle",
              "Age (men >45, women >55)"
            ]
          },
          {
            id: "medications",
            label: "Cardiac Medications",
            type: "long-answer",
            required: false,
            placeholder: "Beta-blockers, ACE inhibitors, statins, anticoagulants, etc."
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: true,
            placeholder: "BP (both arms), HR, RR, O2 sat, Weight"
          },
          {
            id: "general-appearance",
            label: "General Appearance",
            type: "short-answer",
            required: true,
            placeholder: "Distress level, cyanosis, diaphoresis, pallor"
          },
          {
            id: "cardiovascular-exam",
            label: "Cardiovascular Examination",
            type: "long-answer",
            required: true,
            placeholder: "Inspection, palpation, auscultation of heart and vessels"
          },
          {
            id: "heart-sounds",
            label: "Heart Sounds",
            type: "short-answer",
            required: true,
            placeholder: "S1, S2, murmurs, gallops, rubs"
          },
          {
            id: "peripheral-pulses",
            label: "Peripheral Pulses",
            type: "short-answer",
            required: true,
            placeholder: "Carotid, radial, femoral, pedal pulses"
          },
          {
            id: "extremities",
            label: "Extremities",
            type: "short-answer",
            required: true,
            placeholder: "Edema, clubbing, cyanosis, temperature"
          },
          {
            id: "pulmonary-exam",
            label: "Pulmonary Examination",
            type: "short-answer",
            required: true,
            placeholder: "Breath sounds, rales, wheezes, effort"
          },
          {
            id: "diagnostic-results",
            label: "Diagnostic Results",
            type: "long-answer",
            required: false,
            placeholder: "ECG, Echo, stress test, cardiac cath, labs"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Cardiac Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Primary cardiovascular condition"
          },
          {
            id: "nyha-class",
            label: "NYHA Functional Class",
            type: "dropdown",
            required: false,
            options: [
              "Class I - No limitation",
              "Class II - Slight limitation",
              "Class III - Marked limitation",
              "Class IV - Symptoms at rest"
            ]
          },
          {
            id: "risk-stratification",
            label: "Risk Stratification",
            type: "dropdown",
            required: false,
            options: [
              "Low risk",
              "Intermediate risk",
              "High risk",
              "Very high risk"
            ]
          },
          {
            id: "secondary-diagnoses",
            label: "Secondary Diagnoses",
            type: "long-answer",
            required: false,
            placeholder: "Comorbid conditions affecting cardiac care"
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "medications",
            label: "Medication Management",
            type: "long-answer",
            required: false,
            placeholder: "Start, stop, or adjust cardiac medications"
          },
          {
            id: "lifestyle-modifications",
            label: "Lifestyle Modifications",
            type: "multiple-choice",
            required: false,
            options: [
              "Smoking cessation",
              "Diet modification (low sodium, heart healthy)",
              "Exercise program/cardiac rehab",
              "Weight management",
              "Stress reduction",
              "Alcohol limitation",
              "Sleep optimization"
            ]
          },
          {
            id: "procedures",
            label: "Procedures/Interventions",
            type: "long-answer",
            required: false,
            placeholder: "Cath, ablation, device implantation, surgery"
          },
          {
            id: "monitoring",
            label: "Monitoring Plan",
            type: "long-answer",
            required: false,
            placeholder: "Holter, event monitor, home BP monitoring"
          },
          {
            id: "follow-up",
            label: "Follow-up Plan",
            type: "short-answer",
            required: true,
            placeholder: "Return visit, lab work, imaging schedule"
          }
        ]
      }
    }
  },
  {
    templateName: "Dermatology Consultation",
    description: "Specialized SOAP template for dermatological conditions and skin assessments",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Primary skin concern"
          },
          {
            id: "lesion-characteristics",
            label: "Lesion Characteristics",
            type: "multiple-choice",
            required: true,
            options: [
              "New lesion",
              "Changing existing lesion",
              "Itchy/Pruritic",
              "Painful",
              "Bleeding",
              "Growing",
              "Color changes",
              "Texture changes",
              "Multiple lesions",
              "Single lesion"
            ]
          },
          {
            id: "duration",
            label: "Duration of Symptoms",
            type: "short-answer",
            required: true,
            placeholder: "How long has this been present?"
          },
          {
            id: "associated-symptoms",
            label: "Associated Symptoms",
            type: "multiple-choice",
            required: true,
            options: [
              "Itching",
              "Burning",
              "Pain",
              "Numbness",
              "Drainage",
              "Fever",
              "Fatigue",
              "Joint pain",
              "Hair loss",
              "Nail changes"
            ]
          },
          {
            id: "triggers",
            label: "Potential Triggers",
            type: "long-answer",
            required: false,
            placeholder: "Sun exposure, new products, medications, stress, etc."
          },
          {
            id: "previous-treatments",
            label: "Previous Treatments",
            type: "long-answer",
            required: false,
            placeholder: "Topical treatments, oral medications, procedures tried"
          },
          {
            id: "family-history",
            label: "Family History",
            type: "short-answer",
            required: false,
            placeholder: "Skin cancer, autoimmune conditions, similar skin issues"
          },
          {
            id: "sun-exposure",
            label: "Sun Exposure History",
            type: "long-answer",
            required: false,
            placeholder: "Occupational exposure, recreational, sunscreen use, burns"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: false,
            placeholder: "If systemically relevant"
          },
          {
            id: "general-skin-exam",
            label: "General Skin Examination",
            type: "long-answer",
            required: true,
            placeholder: "Overall skin condition, hydration, color, temperature"
          },
          {
            id: "primary-lesion",
            label: "Primary Lesion Description",
            type: "long-answer",
            required: true,
            placeholder: "Size, shape, color, borders, elevation, texture, location"
          },
          {
            id: "lesion-morphology",
            label: "Lesion Morphology",
            type: "dropdown",
            required: false,
            options: [
              "Macule/Patch",
              "Papule/Plaque",
              "Nodule/Tumor",
              "Vesicle/Bulla",
              "Pustule",
              "Wheal",
              "Scale/Crust",
              "Erosion/Ulcer",
              "Atrophy/Scar"
            ]
          },
          {
            id: "distribution-pattern",
            label: "Distribution Pattern",
            type: "multiple-choice",
            required: false,
            options: [
              "Localized",
              "Generalized",
              "Symmetric",
              "Asymmetric",
              "Sun-exposed areas",
              "Flexural",
              "Extensor surfaces",
              "Acral",
              "Mucosal involvement"
            ]
          },
          {
            id: "dermoscopy",
            label: "Dermoscopy Findings",
            type: "long-answer",
            required: false,
            placeholder: "Dermoscopic features if applicable"
          },
          {
            id: "additional-findings",
            label: "Additional Findings",
            type: "long-answer",
            required: false,
            placeholder: "Lymph nodes, nails, hair, mucous membranes"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Most likely dermatologic diagnosis"
          },
          {
            id: "differential-diagnosis",
            label: "Differential Diagnosis",
            type: "long-answer",
            required: true,
            placeholder: "Other possible diagnoses to consider"
          },
          {
            id: "malignancy-risk",
            label: "Malignancy Risk Assessment",
            type: "dropdown",
            required: false,
            options: [
              "Benign appearance",
              "Low suspicion",
              "Moderate suspicion",
              "High suspicion",
              "Requires biopsy"
            ]
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "topical-treatments",
            label: "Topical Treatments",
            type: "long-answer",
            required: false,
            placeholder: "Topical medications, moisturizers, cleansers"
          },
          {
            id: "systemic-treatments",
            label: "Systemic Treatments",
            type: "long-answer",
            required: false,
            placeholder: "Oral medications if indicated"
          },
          {
            id: "procedures",
            label: "Procedures",
            type: "multiple-choice",
            required: false,
            options: [
              "Biopsy (punch/shave/excisional)",
              "Cryotherapy",
              "Electrodesiccation",
              "Surgical excision",
              "Laser therapy",
              "Photodynamic therapy",
              "Injection therapy",
              "Mohs surgery referral"
            ]
          },
          {
            id: "patient-education",
            label: "Patient Education",
            type: "long-answer",
            required: false,
            placeholder: "Sun protection, skincare routine, warning signs"
          },
          {
            id: "follow-up",
            label: "Follow-up Plan",
            type: "short-answer",
            required: true,
            placeholder: "Return visit timeline, biopsy results, monitoring"
          }
        ]
      }
    },
    bodyChartConfig: {
      enabled: true,
      allowedViews: ['front-male', 'back-male', 'front-female', 'back-female'],
      markerTypes: [
        { id: 'lesion', label: 'Lesion', color: '#dc2626', icon: '🔴' },
        { id: 'rash', label: 'Rash', color: '#ea580c', icon: '🟠' },
        { id: 'mole', label: 'Mole', color: '#92400e', icon: '🟤' },
        { id: 'scar', label: 'Scar', color: '#6b7280', icon: '⚪' }
      ]
    }
  },
  {
    templateName: "Pediatric Assessment",
    description: "Age-appropriate SOAP template for pediatric consultations and well-child visits",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint (Parent/Guardian Report)",
            type: "short-answer",
            required: true,
            placeholder: "Primary concern brought by parent/guardian"
          },
          {
            id: "history-present-illness",
            label: "History of Present Illness",
            type: "long-answer",
            required: true,
            placeholder: "Onset, duration, severity, associated symptoms"
          },
          {
            id: "fever-pattern",
            label: "Fever Pattern (if applicable)",
            type: "short-answer",
            required: false,
            placeholder: "Temperature readings, pattern, response to antipyretics"
          },
          {
            id: "appetite-feeding",
            label: "Appetite & Feeding",
            type: "dropdown",
            required: true,
            options: [
              "Normal appetite/feeding",
              "Decreased appetite",
              "Refusing feeds",
              "Vomiting after feeds",
              "Difficulty swallowing",
              "Increased appetite"
            ]
          },
          {
            id: "sleep-patterns",
            label: "Sleep Patterns",
            type: "short-answer",
            required: false,
            placeholder: "Changes in sleep, night wakings, difficulty settling"
          },
          {
            id: "behavior-changes",
            label: "Behavioral Changes",
            type: "multiple-choice",
            required: false,
            options: [
              "More irritable than usual",
              "Less active/playful",
              "Difficulty consoling",
              "Changes in mood",
              "Regression in behaviors",
              "New behaviors",
              "School performance changes"
            ]
          },
          {
            id: "developmental-concerns",
            label: "Developmental Concerns",
            type: "long-answer",
            required: true,
            placeholder: "Milestones, speech, motor skills, social development"
          },
          {
            id: "birth-history",
            label: "Birth History (if relevant)",
            type: "long-answer",
            required: false,
            placeholder: "Gestational age, birth weight, complications"
          },
          {
            id: "immunizations",
            label: "Immunization Status",
            type: "short-answer",
            required: true,
            placeholder: "Up to date, recent vaccines, reactions"
          },
          {
            id: "family-history",
            label: "Family History",
            type: "long-answer",
            required: false,
            placeholder: "Relevant family medical conditions"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: true,
            placeholder: "Temperature, HR, RR, BP (if age appropriate), O2 sat"
          },
          {
            id: "growth-parameters",
            label: "Growth Parameters",
            type: "short-answer",
            required: true,
            placeholder: "Weight, height/length, head circumference (if <2 years), percentiles"
          },
          {
            id: "general-appearance",
            label: "General Appearance",
            type: "short-answer",
            required: true,
            placeholder: "Alert, active, interactive, distress level, hydration"
          },
          {
            id: "heent-exam",
            label: "HEENT Examination",
            type: "long-answer",
            required: true,
            placeholder: "Head, eyes, ears, nose, throat findings"
          },
          {
            id: "cardiovascular-exam",
            label: "Cardiovascular",
            type: "short-answer",
            required: true,
            placeholder: "Heart rate, rhythm, murmurs, perfusion"
          },
          {
            id: "respiratory-exam",
            label: "Respiratory",
            type: "short-answer",
            required: true,
            placeholder: "Breath sounds, work of breathing, retractions"
          },
          {
            id: "abdominal-exam",
            label: "Abdominal",
            type: "short-answer",
            required: true,
            placeholder: "Inspection, palpation, bowel sounds"
          },
          {
            id: "neurological-exam",
            label: "Neurological",
            type: "long-answer",
            required: true,
            placeholder: "Alertness, tone, reflexes, age-appropriate responses"
          },
          {
            id: "skin-exam",
            label: "Skin",
            type: "short-answer",
            required: true,
            placeholder: "Color, rashes, lesions, hydration"
          },
          {
            id: "developmental-assessment",
            label: "Developmental Assessment",
            type: "long-answer",
            required: false,
            placeholder: "Age-appropriate milestones, interactions, play"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Primary pediatric diagnosis"
          },
          {
            id: "growth-development",
            label: "Growth & Development",
            type: "dropdown",
            required: false,
            options: [
              "Appropriate for age",
              "Accelerated growth",
              "Growth concerns",
              "Developmental delays",
              "Advanced development"
            ]
          },
          {
            id: "severity-assessment",
            label: "Severity Assessment",
            type: "dropdown",
            required: false,
            options: [
              "Mild condition",
              "Moderate condition",
              "Severe condition",
              "Critical condition"
            ]
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "treatment-plan",
            label: "Treatment Plan",
            type: "long-answer",
            required: true,
            placeholder: "Age-appropriate medications, dosing, interventions"
          },
          {
            id: "parent-education",
            label: "Parent/Guardian Education",
            type: "long-answer",
            required: true,
            placeholder: "Care instructions, what to watch for, when to return"
          },
          {
            id: "safety-counseling",
            label: "Safety Counseling",
            type: "multiple-choice",
            required: false,
            options: [
              "Car seat safety",
              "Sleep safety",
              "Injury prevention",
              "Poison prevention",
              "Water safety",
              "Bicycle/helmet safety",
              "Internet safety",
              "Stranger safety"
            ]
          },
          {
            id: "nutrition-guidance",
            label: "Nutrition Guidance",
            type: "long-answer",
            required: false,
            placeholder: "Feeding recommendations, dietary advice"
          },
          {
            id: "follow-up",
            label: "Follow-up Instructions",
            type: "short-answer",
            required: true,
            placeholder: "Return visit schedule, warning signs, well-child care"
          }
        ]
      }
    }
  },
  {
    templateName: "Mental Health Assessment",
    description: "Comprehensive SOAP template for psychiatric and mental health evaluations",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Patient's stated reason for visit"
          },
          {
            id: "history-present-illness",
            label: "History of Present Illness",
            type: "long-answer",
            required: true,
            placeholder: "Onset, triggers, course, severity of current symptoms"
          },
          {
            id: "mood-symptoms",
            label: "Mood Symptoms",
            type: "multiple-choice",
            required: true,
            options: [
              "Depressed mood",
              "Elevated mood",
              "Irritability",
              "Anxiety",
              "Mood swings",
              "Emotional numbness",
              "Excessive guilt",
              "Hopelessness",
              "Mood stability"
            ]
          },
          {
            id: "cognitive-symptoms",
            label: "Cognitive Symptoms",
            type: "multiple-choice",
            required: false,
            options: [
              "Poor concentration",
              "Memory problems",
              "Indecisiveness",
              "Racing thoughts",
              "Slow thinking",
              "Confusion",
              "Poor judgment",
              "Cognitive clarity"
            ]
          },
          {
            id: "sleep-patterns",
            label: "Sleep Patterns",
            type: "short-answer",
            required: true,
            placeholder: "Sleep quality, duration, insomnia, hypersomnia"
          },
          {
            id: "appetite-weight",
            label: "Appetite & Weight Changes",
            type: "short-answer",
            required: false,
            placeholder: "Changes in appetite, weight gain/loss"
          },
          {
            id: "energy-level",
            label: "Energy Level",
            type: "dropdown",
            required: false,
            options: [
              "Normal energy",
              "Decreased energy/fatigue",
              "Increased energy",
              "Restlessness",
              "Psychomotor agitation",
              "Psychomotor retardation"
            ]
          },
          {
            id: "suicidal-ideation",
            label: "Suicidal Ideation Assessment",
            type: "long-answer",
            required: true,
            placeholder: "Thoughts, plans, means, intent, protective factors"
          },
          {
            id: "homicidal-ideation",
            label: "Homicidal Ideation Assessment",
            type: "long-answer",
            required: true,
            placeholder: "Thoughts of harm to others, plans, intent"
          },
          {
            id: "substance-use",
            label: "Substance Use",
            type: "long-answer",
            required: false,
            placeholder: "Alcohol, drugs, tobacco use patterns"
          },
          {
            id: "psychiatric-history",
            label: "Psychiatric History",
            type: "long-answer",
            required: false,
            placeholder: "Previous diagnoses, hospitalizations, treatments"
          },
          {
            id: "medications",
            label: "Current Medications",
            type: "long-answer",
            required: false,
            placeholder: "Psychiatric medications, compliance, side effects"
          },
          {
            id: "psychosocial-stressors",
            label: "Psychosocial Stressors",
            type: "long-answer",
            required: false,
            placeholder: "Recent life events, ongoing stressors"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: false,
            placeholder: "If medically relevant"
          },
          {
            id: "general-appearance",
            label: "General Appearance",
            type: "long-answer",
            required: true,
            placeholder: "Grooming, dress, hygiene, apparent age"
          },
          {
            id: "behavior",
            label: "Behavior",
            type: "long-answer",
            required: true,
            placeholder: "Cooperation, eye contact, psychomotor activity"
          },
          {
            id: "speech",
            label: "Speech",
            type: "short-answer",
            required: true,
            placeholder: "Rate, volume, tone, fluency, spontaneity"
          },
          {
            id: "mood-affect",
            label: "Mood & Affect",
            type: "short-answer",
            required: true,
            placeholder: "Stated mood vs observed affect, range, appropriateness"
          },
          {
            id: "thought-process",
            label: "Thought Process",
            type: "dropdown",
            required: true,
            options: [
              "Linear and goal-directed",
              "Circumstantial",
              "Tangential",
              "Loose associations",
              "Flight of ideas",
              "Thought blocking",
              "Perseveration"
            ]
          },
          {
            id: "thought-content",
            label: "Thought Content",
            type: "long-answer",
            required: true,
            placeholder: "Delusions, obsessions, compulsions, phobias, suicidal/homicidal ideation"
          },
          {
            id: "perceptual-disturbances",
            label: "Perceptual Disturbances",
            type: "long-answer",
            required: true,
            placeholder: "Hallucinations (auditory, visual, tactile, etc.)"
          },
          {
            id: "cognitive-function",
            label: "Cognitive Function",
            type: "long-answer",
            required: true,
            placeholder: "Orientation, memory, attention, concentration, abstract thinking"
          },
          {
            id: "insight-judgment",
            label: "Insight & Judgment",
            type: "short-answer",
            required: true,
            placeholder: "Patient's understanding of illness and decision-making capacity"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Psychiatric Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "DSM-5 diagnosis with specifiers"
          },
          {
            id: "secondary-diagnoses",
            label: "Secondary Diagnoses",
            type: "long-answer",
            required: false,
            placeholder: "Comorbid psychiatric or medical conditions"
          },
          {
            id: "risk-assessment",
            label: "Risk Assessment",
            type: "dropdown",
            required: true,
            options: [
              "Low risk",
              "Moderate risk",
              "High risk - outpatient safety plan",
              "High risk - requires hospitalization",
              "Imminent danger"
            ]
          },
          {
            id: "functional-assessment",
            label: "Functional Assessment",
            type: "short-answer",
            required: false,
            placeholder: "GAF score, impact on daily functioning"
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "pharmacotherapy",
            label: "Pharmacotherapy",
            type: "long-answer",
            required: false,
            placeholder: "Medications to start, stop, or adjust"
          },
          {
            id: "psychotherapy",
            label: "Psychotherapy",
            type: "multiple-choice",
            required: false,
            options: [
              "Cognitive Behavioral Therapy (CBT)",
              "Dialectical Behavior Therapy (DBT)",
              "Interpersonal Therapy (IPT)",
              "Psychodynamic therapy",
              "Family therapy",
              "Group therapy",
              "EMDR",
              "Supportive therapy"
            ]
          },
          {
            id: "safety-planning",
            label: "Safety Planning",
            type: "long-answer",
            required: true,
            placeholder: "Coping strategies, support contacts, crisis resources"
          },
          {
            id: "patient-education",
            label: "Patient Education",
            type: "long-answer",
            required: false,
            placeholder: "Diagnosis explanation, treatment options, medication education"
          },
          {
            id: "referrals",
            label: "Referrals",
            type: "long-answer",
            required: false,
            placeholder: "Specialty referrals, case management, social services"
          },
          {
            id: "follow-up",
            label: "Follow-up Plan",
            type: "short-answer",
            required: true,
            placeholder: "Return visit schedule, crisis contact information"
          }
        ]
      }
    }
  },
  {
    templateName: "Physical Therapy Assessment",
    description: "Comprehensive SOAP template for physical therapy evaluations and treatments",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Primary physical therapy concern"
          },
          {
            id: "current-pain-level",
            label: "Current Pain Level (0-10)",
            type: "pain-scale",
            required: true,
            min: 0,
            max: 10
          },
          {
            id: "pain-characteristics",
            label: "Pain Characteristics",
            type: "multiple-choice",
            required: false,
            options: [
              "Sharp/Stabbing",
              "Dull/Aching",
              "Burning",
              "Throbbing",
              "Shooting",
              "Cramping",
              "Stiffness",
              "Constant",
              "Intermittent",
              "Progressive"
            ]
          },
          {
            id: "functional-limitations",
            label: "Functional Limitations",
            type: "multiple-choice",
            required: true,
            options: [
              "Walking",
              "Stair climbing",
              "Lifting/Carrying",
              "Reaching overhead",
              "Bending/Stooping",
              "Sitting tolerance",
              "Standing tolerance",
              "Sleeping",
              "Work activities",
              "Sport/Recreation"
            ]
          },
          {
            id: "goals",
            label: "Patient Goals",
            type: "long-answer",
            required: true,
            placeholder: "What does the patient hope to achieve with PT?"
          },
          {
            id: "activity-level",
            label: "Prior Level of Function",
            type: "short-answer",
            required: true,
            placeholder: "Activity level before injury/condition"
          },
          {
            id: "aggravating-factors",
            label: "Aggravating Factors",
            type: "long-answer",
            required: false,
            placeholder: "Activities or positions that worsen symptoms"
          },
          {
            id: "easing-factors",
            label: "Easing Factors",
            type: "long-answer",
            required: false,
            placeholder: "Activities, positions, or treatments that help"
          },
          {
            id: "24-hour-pattern",
            label: "24-Hour Symptom Pattern",
            type: "short-answer",
            required: true,
            placeholder: "How symptoms vary throughout the day"
          },
          {
            id: "previous-treatments",
            label: "Previous Treatments",
            type: "long-answer",
            required: false,
            placeholder: "PT, medications, injections, surgery"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: false,
            placeholder: "If relevant for condition/exercise"
          },
          {
            id: "observation-posture",
            label: "Observation & Posture",
            type: "long-answer",
            required: true,
            placeholder: "Static posture, alignment, deformities"
          },
          {
            id: "gait-analysis",
            label: "Gait Analysis",
            type: "long-answer",
            required: true,
            placeholder: "Gait pattern, assistive devices, abnormalities"
          },
          {
            id: "range-of-motion",
            label: "Range of Motion",
            type: "long-answer",
            required: true,
            placeholder: "AROM/PROM measurements with goniometry"
          },
          {
            id: "muscle-strength",
            label: "Muscle Strength Testing",
            type: "long-answer",
            required: true,
            placeholder: "Manual muscle testing (0-5 scale) or dynamometry"
          },
          {
            id: "muscle-length",
            label: "Muscle Length/Flexibility",
            type: "long-answer",
            required: false,
            placeholder: "Flexibility tests, muscle length assessments"
          },
          {
            id: "neurological-tests",
            label: "Neurological Tests",
            type: "long-answer",
            required: false,
            placeholder: "Reflexes, sensation, coordination, balance"
          },
          {
            id: "special-tests",
            label: "Special Tests",
            type: "long-answer",
            required: false,
            placeholder: "Joint-specific or condition-specific tests"
          },
          {
            id: "functional-tests",
            label: "Functional Tests",
            type: "long-answer",
            required: false,
            placeholder: "Functional movement screening, activity-specific tests"
          },
          {
            id: "palpation",
            label: "Palpation",
            type: "long-answer",
            required: false,
            placeholder: "Tenderness, swelling, temperature, muscle tone"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-impairments",
            label: "Primary Impairments",
            type: "long-answer",
            required: true,
            placeholder: "Key impairments identified"
          },
          {
            id: "functional-limitations",
            label: "Functional Limitations",
            type: "long-answer",
            required: true,
            placeholder: "Activities patient cannot perform"
          },
          {
            id: "participation-restrictions",
            label: "Participation Restrictions",
            type: "long-answer",
            required: false,
            placeholder: "Life roles affected by condition"
          },
          {
            id: "prognosis",
            label: "Prognosis",
            type: "dropdown",
            required: true,
            options: [
              "Excellent - Full recovery expected",
              "Good - Near full recovery expected",
              "Fair - Partial recovery expected",
              "Poor - Limited recovery expected",
              "Guarded - Uncertain outcome"
            ]
          },
          {
            id: "pt-diagnosis",
            label: "Physical Therapy Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "PT diagnosis/practice pattern"
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "frequency-duration",
            label: "Frequency & Duration",
            type: "short-answer",
            required: true,
            placeholder: "How often and for how long (e.g., 3x/week for 6 weeks)"
          },
          {
            id: "short-term-goals",
            label: "Short-term Goals (2-4 weeks)",
            type: "long-answer",
            required: true,
            placeholder: "Specific, measurable, achievable goals"
          },
          {
            id: "long-term-goals",
            label: "Long-term Goals (6-8 weeks)",
            type: "long-answer",
            required: true,
            placeholder: "Functional outcome goals"
          },
          {
            id: "interventions",
            label: "Planned Interventions",
            type: "multiple-choice",
            required: true,
            options: [
              "Therapeutic exercise",
              "Manual therapy",
              "Neuromuscular re-education",
              "Gait training",
              "Balance training",
              "Postural training",
              "Functional training",
              "Patient education",
              "Modalities (heat/cold/electrical)",
              "Home exercise program"
            ]
          },
          {
            id: "home-program",
            label: "Home Exercise Program",
            type: "long-answer",
            required: true,
            placeholder: "Specific exercises to be performed at home"
          },
          {
            id: "patient-education",
            label: "Patient Education",
            type: "long-answer",
            required: false,
            placeholder: "Education provided regarding condition and self-management"
          },
          {
            id: "precautions",
            label: "Precautions/Contraindications",
            type: "long-answer",
            required: false,
            placeholder: "Any precautions or activities to avoid"
          }
        ]
      }
    },
    bodyChartConfig: {
      enabled: true,
      allowedViews: ['front-male', 'back-male', 'front-female', 'back-female'],
      markerTypes: [
        { id: 'pain', label: 'Pain', color: '#ef4444', icon: '⚡' },
        { id: 'numbness', label: 'Numbness', color: '#3b82f6', icon: '❄️' },
        { id: 'weakness', label: 'Weakness', color: '#8b5cf6', icon: '💪' },
        { id: 'stiffness', label: 'Stiffness', color: '#f59e0b', icon: '🔒' }
      ]
    }
  },
  {
    templateName: "Emergency Medicine Assessment",
    description: "Rapid assessment SOAP template for emergency department encounters",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Primary presenting complaint"
          },
          {
            id: "triage-level",
            label: "Triage Level",
            type: "dropdown",
            required: true,
            options: [
              "Level 1 - Resuscitation",
              "Level 2 - Emergent",
              "Level 3 - Urgent",
              "Level 4 - Less Urgent",
              "Level 5 - Non-urgent"
            ]
          },
          {
            id: "history-present-illness",
            label: "History of Present Illness",
            type: "long-answer",
            required: true,
            placeholder: "OPQRST: Onset, Provocation, Quality, Region/Radiation, Severity, Timing"
          },
          {
            id: "pain-scale",
            label: "Pain Scale (0-10)",
            type: "pain-scale",
            required: true,
            min: 0,
            max: 10
          },
          {
            id: "associated-symptoms",
            label: "Associated Symptoms",
            type: "multiple-choice",
            required: true,
            options: [
              "Nausea/Vomiting",
              "Diarrhea",
              "Fever/Chills",
              "Shortness of breath",
              "Chest pain",
              "Dizziness",
              "Headache",
              "Weakness",
              "Numbness",
              "Visual changes",
              "Palpitations",
              "Syncope"
            ]
          },
          {
            id: "last-oral-intake",
            label: "Last Oral Intake",
            type: "short-answer",
            required: false,
            placeholder: "Time and type of last food/drink"
          },
          {
            id: "medications",
            label: "Current Medications",
            type: "long-answer",
            required: false,
            placeholder: "Including recent changes or missed doses"
          },
          {
            id: "allergies",
            label: "Allergies",
            type: "short-answer",
            required: true,
            placeholder: "Drug allergies and type of reaction"
          },
          {
            id: "pertinent-history",
            label: "Pertinent Past Medical History",
            type: "long-answer",
            required: false,
            placeholder: "Relevant medical conditions and surgeries"
          },
          {
            id: "social-history",
            label: "Pertinent Social History",
            type: "short-answer",
            required: false,
            placeholder: "Tobacco, alcohol, drugs relevant to presentation"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: true,
            placeholder: "BP, HR, RR, Temp, O2 Sat, Pain Score"
          },
          {
            id: "general-appearance",
            label: "General Appearance",
            type: "short-answer",
            required: true,
            placeholder: "Toxic vs non-toxic, distress level, mental status"
          },
          {
            id: "primary-survey",
            label: "Primary Survey (if applicable)",
            type: "short-answer",
            required: false,
            placeholder: "ABCDE assessment for trauma/critical patients"
          },
          {
            id: "focused-exam",
            label: "Focused Physical Examination",
            type: "long-answer",
            required: true,
            placeholder: "System-specific examination based on chief complaint"
          },
          {
            id: "neurological-assessment",
            label: "Neurological Assessment",
            type: "short-answer",
            required: false,
            placeholder: "Mental status, GCS, focal deficits"
          },
          {
            id: "diagnostic-results",
            label: "Diagnostic Results",
            type: "long-answer",
            required: false,
            placeholder: "Labs, imaging, ECG, point-of-care testing"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Working diagnosis for ED encounter"
          },
          {
            id: "differential-diagnosis",
            label: "Differential Diagnosis",
            type: "long-answer",
            required: false,
            placeholder: "Other conditions to consider or rule out"
          },
          {
            id: "acuity-level",
            label: "Acuity Level",
            type: "dropdown",
            required: true,
            options: [
              "Stable",
              "Potentially unstable",
              "Unstable",
              "Critical"
            ]
          },
          {
            id: "disposition-planning",
            label: "Disposition Planning",
            type: "dropdown",
            required: true,
            options: [
              "Discharge home",
              "Observation",
              "Admission to floor",
              "Admission to ICU",
              "Transfer to higher level of care",
              "Psychiatric evaluation"
            ]
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "immediate-interventions",
            label: "Immediate Interventions",
            type: "long-answer",
            required: false,
            placeholder: "Urgent treatments, medications, procedures"
          },
          {
            id: "diagnostic-plan",
            label: "Diagnostic Plan",
            type: "long-answer",
            required: false,
            placeholder: "Additional studies needed"
          },
          {
            id: "therapeutic-plan",
            label: "Therapeutic Plan",
            type: "long-answer",
            required: true,
            placeholder: "Treatments, medications, supportive care"
          },
          {
            id: "consultations",
            label: "Consultations",
            type: "long-answer",
            required: false,
            placeholder: "Specialty services to consult"
          },
          {
            id: "discharge-instructions",
            label: "Discharge Instructions",
            type: "long-answer",
            required: false,
            placeholder: "Home care instructions, return precautions"
          },
          {
            id: "follow-up",
            label: "Follow-up Plan",
            type: "short-answer",
            required: false,
            placeholder: "PCP follow-up, specialist referrals, return if needed"
          }
        ]
      }
    }
  },
  {
    templateName: "OB/GYN Consultation",
    description: "Specialized SOAP template for obstetrics and gynecology consultations",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Primary gynecologic or obstetric concern"
          },
          {
            id: "menstrual-history",
            label: "Menstrual History",
            type: "long-answer",
            required: true,
            placeholder: "LMP, cycle length, flow, regularity, age at menarche"
          },
          {
            id: "obstetric-history",
            label: "Obstetric History (G_P_A_L)",
            type: "short-answer",
            required: true,
            placeholder: "Gravida, Para, Abortions, Living children"
          },
          {
            id: "contraceptive-history",
            label: "Contraceptive History",
            type: "short-answer",
            required: true,
            placeholder: "Current and past contraceptive methods"
          },
          {
            id: "sexual-history",
            label: "Sexual History",
            type: "long-answer",
            required: false,
            placeholder: "Sexual activity, concerns, STI history"
          },
          {
            id: "pregnancy-symptoms",
            label: "Pregnancy Symptoms (if applicable)",
            type: "multiple-choice",
            required: false,
            options: [
              "Nausea/Vomiting",
              "Breast tenderness",
              "Fatigue",
              "Urinary frequency",
              "Mood changes",
              "Food aversions",
              "Missed periods",
              "Positive pregnancy test"
            ]
          },
          {
            id: "gynecologic-symptoms",
            label: "Gynecologic Symptoms",
            type: "multiple-choice",
            required: false,
            options: [
              "Abnormal vaginal bleeding",
              "Vaginal discharge",
              "Pelvic pain",
              "Dysmenorrhea",
              "Dyspareunia",
              "Urinary symptoms",
              "Breast changes",
              "Hot flashes",
              "Mood changes"
            ]
          },
          {
            id: "screening-history",
            label: "Screening History",
            type: "long-answer",
            required: false,
            placeholder: "Last Pap smear, mammogram, bone density, colonoscopy"
          },
          {
            id: "family-history",
            label: "Family History",
            type: "long-answer",
            required: false,
            placeholder: "Breast, ovarian, endometrial, colon cancer; genetic syndromes"
          },
          {
            id: "medications",
            label: "Current Medications",
            type: "long-answer",
            required: false,
            placeholder: "Hormones, supplements, prenatal vitamins"
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "vital-signs",
            label: "Vital Signs",
            type: "short-answer",
            required: true,
            placeholder: "BP, HR, RR, Temp, Weight, BMI"
          },
          {
            id: "general-appearance",
            label: "General Appearance",
            type: "short-answer",
            required: true,
            placeholder: "Well-appearing, distress level, nutritional status"
          },
          {
            id: "breast-exam",
            label: "Breast Examination",
            type: "long-answer",
            required: false,
            placeholder: "Inspection, palpation, lymph nodes"
          },
          {
            id: "abdominal-exam",
            label: "Abdominal Examination",
            type: "short-answer",
            required: true,
            placeholder: "Inspection, palpation, masses, tenderness"
          },
          {
            id: "pelvic-exam",
            label: "Pelvic Examination",
            type: "long-answer",
            required: false,
            placeholder: "External genitalia, speculum exam, bimanual exam"
          },
          {
            id: "cervical-findings",
            label: "Cervical Findings",
            type: "short-answer",
            required: false,
            placeholder: "Appearance, discharge, lesions, motion tenderness"
          },
          {
            id: "uterine-findings",
            label: "Uterine Findings",
            type: "short-answer",
            required: false,
            placeholder: "Size, position, mobility, tenderness"
          },
          {
            id: "adnexal-exam",
            label: "Adnexal Examination",
            type: "short-answer",
            required: false,
            placeholder: "Masses, tenderness, enlargement"
          },
          {
            id: "laboratory-results",
            label: "Laboratory Results",
            type: "long-answer",
            required: false,
            placeholder: "Pregnancy test, Pap smear, cultures, hormone levels"
          },
          {
            id: "imaging-results",
            label: "Imaging Results",
            type: "long-answer",
            required: false,
            placeholder: "Ultrasound, mammography, MRI findings"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Primary gynecologic or obstetric diagnosis"
          },
          {
            id: "gestational-age",
            label: "Gestational Age (if pregnant)",
            type: "short-answer",
            required: false,
            placeholder: "Weeks + days of gestation"
          },
          {
            id: "risk-factors",
            label: "Risk Factors",
            type: "long-answer",
            required: false,
            placeholder: "Obstetric or gynecologic risk factors"
          },
          {
            id: "differential-diagnosis",
            label: "Differential Diagnosis",
            type: "long-answer",
            required: false,
            placeholder: "Other conditions to consider"
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "contraceptive-counseling",
            label: "Contraceptive Counseling",
            type: "long-answer",
            required: false,
            placeholder: "Contraceptive options discussed"
          },
          {
            id: "prenatal-care",
            label: "Prenatal Care Plan (if pregnant)",
            type: "long-answer",
            required: false,
            placeholder: "Prenatal vitamins, screening tests, visit schedule"
          },
          {
            id: "medications",
            label: "Medications",
            type: "long-answer",
            required: false,
            placeholder: "Hormones, antibiotics, prenatal vitamins"
          },
          {
            id: "procedures",
            label: "Procedures",
            type: "multiple-choice",
            required: false,
            options: [
              "Pap smear",
              "Colposcopy",
              "Endometrial biopsy",
              "IUD insertion/removal",
              "Cryotherapy",
              "LEEP procedure",
              "Ultrasound",
              "Hysteroscopy"
            ]
          },
          {
            id: "screening-recommendations",
            label: "Screening Recommendations",
            type: "long-answer",
            required: false,
            placeholder: "Mammography, bone density, colonoscopy, genetic testing"
          },
          {
            id: "lifestyle-counseling",
            label: "Lifestyle Counseling",
            type: "multiple-choice",
            required: false,
            options: [
              "Smoking cessation",
              "Weight management",
              "Exercise recommendations",
              "Nutrition counseling",
              "Stress management",
              "Safe sex practices",
              "Alcohol/substance use"
            ]
          },
          {
            id: "patient-education",
            label: "Patient Education",
            type: "long-answer",
            required: false,
            placeholder: "Education provided about condition and treatments"
          },
          {
            id: "follow-up",
            label: "Follow-up Plan",
            type: "short-answer",
            required: true,
            placeholder: "Return visit schedule, specialist referrals"
          }
        ]
      }
    }
  },
  {
    templateName: "Ophthalmology Assessment",
    description: "Comprehensive SOAP template for eye and vision assessments",
    isDefault: false,
    isActive: true,
    sections: {
      subjective: {
        questions: [
          {
            id: "chief-complaint",
            label: "Chief Complaint",
            type: "short-answer",
            required: true,
            placeholder: "Primary eye or vision concern"
          },
          {
            id: "visual-symptoms",
            label: "Visual Symptoms",
            type: "multiple-choice",
            required: true,
            options: [
              "Blurred vision",
              "Double vision",
              "Vision loss",
              "Flashing lights",
              "Floaters",
              "Halos around lights",
              "Night blindness",
              "Photophobia",
              "Color vision changes",
              "Peripheral vision loss"
            ]
          },
          {
            id: "pain-discomfort",
            label: "Pain/Discomfort",
            type: "multiple-choice",
            required: false,
            options: [
              "Eye pain",
              "Headache",
              "Foreign body sensation",
              "Burning",
              "Itching",
              "Dryness",
              "Excessive tearing",
              "Discharge",
              "Redness",
              "Swelling"
            ]
          },
          {
            id: "onset-duration",
            label: "Onset & Duration",
            type: "short-answer",
            required: true,
            placeholder: "When did symptoms start? Sudden or gradual?"
          },
          {
            id: "laterality",
            label: "Laterality",
            type: "dropdown",
            required: true,
            options: [
              "Right eye only",
              "Left eye only",
              "Both eyes",
              "Alternating eyes"
            ]
          },
          {
            id: "aggravating-factors",
            label: "Aggravating Factors",
            type: "short-answer",
            required: false,
            placeholder: "Activities or conditions that worsen symptoms"
          },
          {
            id: "relieving-factors",
            label: "Relieving Factors",
            type: "short-answer",
            required: false,
            placeholder: "What helps improve symptoms"
          },
          {
            id: "previous-eye-problems",
            label: "Previous Eye Problems",
            type: "long-answer",
            required: false,
            placeholder: "Previous eye diseases, surgeries, injuries"
          },
          {
            id: "medications",
            label: "Eye Medications",
            type: "long-answer",
            required: false,
            placeholder: "Current eye drops, ointments, systemic medications"
          },
          {
            id: "family-history",
            label: "Family Eye History",
            type: "long-answer",
            required: false,
            placeholder: "Glaucoma, macular degeneration, retinal detachment, diabetes"
          },
          {
            id: "systemic-conditions",
            label: "Systemic Conditions",
            type: "multiple-choice",
            required: false,
            options: [
              "Diabetes",
              "Hypertension",
              "Autoimmune conditions",
              "Thyroid disease",
              "High cholesterol",
              "Migraine headaches",
              "Blood disorders",
              "Neurological conditions"
            ]
          }
        ]
      },
      objective: {
        questions: [
          {
            id: "visual-acuity",
            label: "Visual Acuity",
            type: "short-answer",
            required: true,
            placeholder: "Distance and near VA for each eye (with/without correction)"
          },
          {
            id: "pupils",
            label: "Pupil Examination",
            type: "short-answer",
            required: true,
            placeholder: "Size, shape, reactivity, RAPD testing"
          },
          {
            id: "external-exam",
            label: "External Examination",
            type: "long-answer",
            required: true,
            placeholder: "Lids, lashes, lacrimal system, conjunctiva, sclera"
          },
          {
            id: "extraocular-movements",
            label: "Extraocular Movements",
            type: "short-answer",
            required: true,
            placeholder: "EOMs, alignment, diplopia testing"
          },
          {
            id: "intraocular-pressure",
            label: "Intraocular Pressure",
            type: "short-answer",
            required: false,
            placeholder: "IOP measurements and method used"
          },
          {
            id: "slit-lamp-exam",
            label: "Slit Lamp Examination",
            type: "long-answer",
            required: true,
            placeholder: "Cornea, anterior chamber, iris, lens findings"
          },
          {
            id: "fundus-exam",
            label: "Fundus Examination",
            type: "long-answer",
            required: true,
            placeholder: "Optic disc, macula, vessels, peripheral retina"
          },
          {
            id: "visual-fields",
            label: "Visual Field Testing",
            type: "short-answer",
            required: false,
            placeholder: "Confrontation or formal perimetry results"
          },
          {
            id: "special-testing",
            label: "Special Testing",
            type: "long-answer",
            required: false,
            placeholder: "OCT, fluorescein angiography, ultrasound, pachymetry"
          }
        ]
      },
      assessment: {
        questions: [
          {
            id: "primary-diagnosis",
            label: "Primary Diagnosis",
            type: "short-answer",
            required: true,
            placeholder: "Primary ophthalmic diagnosis"
          },
          {
            id: "secondary-diagnoses",
            label: "Secondary Diagnoses",
            type: "long-answer",
            required: false,
            placeholder: "Additional eye conditions or systemic factors"
          },
          {
            id: "severity-assessment",
            label: "Severity Assessment",
            type: "dropdown",
            required: false,
            options: [
              "Mild",
              "Moderate",
              "Severe",
              "Vision-threatening",
              "Emergent"
            ]
          },
          {
            id: "prognosis",
            label: "Visual Prognosis",
            type: "dropdown",
            required: false,
            options: [
              "Excellent",
              "Good",
              "Fair",
              "Poor",
              "Guarded"
            ]
          }
        ]
      },
      plan: {
        questions: [
          {
            id: "topical-medications",
            label: "Topical Medications",
            type: "long-answer",
            required: false,
            placeholder: "Eye drops, ointments with dosing instructions"
          },
          {
            id: "systemic-medications",
            label: "Systemic Medications",
            type: "long-answer",
            required: false,
            placeholder: "Oral or systemic treatments"
          },
          {
            id: "procedures",
            label: "Procedures",
            type: "multiple-choice",
            required: false,
            options: [
              "Laser treatment",
              "Injection (intravitreal)",
              "Surgical consultation",
              "Cataract surgery",
              "Glaucoma surgery",
              "Retinal surgery",
              "Corneal procedure",
              "Oculoplastic surgery"
            ]
          },
          {
            id: "optical-management",
            label: "Optical Management",
            type: "long-answer",
            required: false,
            placeholder: "Glasses, contact lenses, low vision aids"
          },
          {
            id: "lifestyle-modifications",
            label: "Lifestyle Modifications",
            type: "multiple-choice",
            required: false,
            options: [
              "UV protection",
              "Eye protection/safety",
              "Computer ergonomics",
              "Diet modifications",
              "Exercise recommendations",
              "Smoking cessation",
              "Diabetic control",
              "Blood pressure management"
            ]
          },
          {
            id: "patient-education",
            label: "Patient Education",
            type: "long-answer",
            required: false,
            placeholder: "Education about condition, medications, warning signs"
          },
          {
            id: "follow-up",
            label: "Follow-up Plan",
            type: "short-answer",
            required: true,
            placeholder: "Return visit schedule, monitoring plan"
          }
        ]
      }
    }
  }
];

async function seedProfessionalSOAPTemplates() {
  try {
    console.log('🏥 Starting to seed professional SOAP templates...');
    
    // Get a sample clinic and user for ownership
    const { ScanCommand } = require('@aws-sdk/lib-dynamodb');
    
    // Find a clinic admin or super admin user
    const userQuery = {
      TableName: 'clinic_users',
      FilterExpression: 'attribute_exists(userId) AND #role IN (:admin1, :admin2)',
      ExpressionAttributeNames: {
        '#role': 'role'
      },
      ExpressionAttributeValues: {
        ':admin1': 'clinic_admin',
        ':admin2': 'super_admin'
      },
      Limit: 1
    };
    
    const userResult = await docClient.send(new ScanCommand(userQuery));
    
    if (!userResult.Items || userResult.Items.length === 0) {
      console.log('❌ No admin user found. Please create a clinic admin user first.');
      return;
    }
    
    const adminUser = userResult.Items[0];
    console.log(`✅ Found admin user: ${adminUser.email}`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const template of professionalTemplates) {
      try {
        const templateData = {
          templateId: uuidv4(),
          templateName: template.templateName,
          description: template.description,
          sections: template.sections,
          bodyChartConfig: template.bodyChartConfig,
          clinicId: adminUser.clinicId,
          createdBy: adminUser.userId,
          createdByName: `${adminUser.firstName} ${adminUser.lastName}`,
          isDefault: template.isDefault,
          isActive: template.isActive,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          version: 1
        };
        
        const putCommand = new PutCommand({
          TableName: 'clinic_soap_templates',
          Item: templateData,
          ConditionExpression: 'attribute_not_exists(templateId)'
        });
        
        await docClient.send(putCommand);
        
        console.log(`✅ Created template: ${template.templateName}`);
        successCount++;
        
      } catch (error) {
        if (error.name === 'ConditionalCheckFailedException') {
          console.log(`ℹ️  Template "${template.templateName}" already exists, skipping...`);
        } else {
          console.error(`❌ Failed to create template "${template.templateName}":`, error.message);
          errorCount++;
        }
      }
    }
    
    console.log('\n🎉 Professional SOAP Templates Seeding Complete!');
    console.log(`✅ Successfully created: ${successCount} templates`);
    console.log(`❌ Errors: ${errorCount} templates`);
    console.log(`📊 Total templates attempted: ${professionalTemplates.length}`);
    
    // List created templates
    console.log('\n📋 Created Templates:');
    professionalTemplates.forEach((template, index) => {
      console.log(`${index + 1}. ${template.templateName}`);
    });
    
  } catch (error) {
    console.error('❌ Error seeding professional SOAP templates:', error);
  }
}

// Run the seeding function
seedProfessionalSOAPTemplates()
  .then(() => {
    console.log('\n✨ Seeding process completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Seeding process failed:', error);
    process.exit(1);
  });
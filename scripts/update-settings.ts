
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Updating LoginSettings with default values...');

  const settings = await prisma.loginSettings.upsert({
    where: { id: 1 },
    update: {
      // General Branding
      institutionName: "MANUEL S. ENVERGA UNIVERSITY",
      institutionSubName: "FOUNDATION CANDELARIA INC",
      footerText: "© 2026 Manuel S. Enverga University Foundation - Candelaria Inc. All Rights Reserved.",
      developerCredits: "Developed by: Kim Lester Lubi Evangelista • Ronnel Maala",

      // Kiosk Step 1 (Department)
      kioskHeaderTitle: "OptiQueue - Optimize Your Flow",
      kioskSubheader: "Select a department to get started",
      kioskWelcomeText: "Welcome to the Manuel S. Enverga University Foundation Candelaria Inc. Electronic Queuing System",
      kioskFooterMessage: "We are committed to providing efficient and courteous service.",
      kioskStep1DevelopedByLabel: "Developed by:",
      kioskStep1RightsReservedText: "All Rights Reserved.",
      kioskStep1LoadingText: "Loading departments...",
      kioskStep1NoDeptsText: "No departments available",

      // Kiosk Step 2 (Service)
      kioskStep2Header: "Select Service",
      kioskStep2Subheader: "Please choose a service",
      kioskStep2DepartmentLabel: "Department",
      kioskStep2ButtonBack: "Back",
      kioskStep2LoadingText: "Loading services...",
      kioskStep2NoServicesText: "No services available for this department",

      // Kiosk Step 3 (Method)
      kioskStep3Header: "Select Method",
      kioskStep3Subheader: "Choose how you want to receive your ticket",
      kioskStep3PrintTitle: "Print Ticket",
      kioskStep3PrintDesc: "Get a physical paper ticket",
      kioskStep3MobileTitle: "Mobile Ticket",
      kioskStep3MobileDesc: "Scan QR to open ticket",
      kioskStep3Note: "Mobile ticket is created now and will open after scanning the QR code.",
      kioskStep3ButtonBack: "Back",
      kioskStep3JoinQueue: "You are about to join the",
      kioskStep3QueueIn: "queue in",
      kioskStep3PositionNote: "Your exact position will be shown on the ticket.",

      // Kiosk Step 4 (Print)
      kioskStep4Header: "Printing Ticket...",
      kioskStep4Subheader: "Please wait while we print your ticket",
      kioskStep4ButtonPrint: "Print Ticket",
      kioskStep4ButtonNew: "New Ticket",
      kioskStep4Note: "After the print dialog closes, the kiosk will return to the start.",
      kioskStep4ServiceLabel: "Service",
      kioskStep4TicketLabel: "Your Ticket Number",
      kioskStep4AheadLabel: "ahead",
      kioskStep4DeptLabel: "Department",
      kioskPrintableWaitingLabel: "Waiting ahead:",
      kioskPrintablePositionLabel: "Position in queue:",
      kioskPrintableTrackLabel: "Track your queue online: optiqueue.online/public-queue",

      // Kiosk Step 5 (Mobile)
      kioskStep5HeaderScan: "Ticket Created",
      kioskStep5SubheaderScan: "Scan the QR code below",
      kioskStep5HeaderDone: "Ticket Generated!",
      kioskStep5SubheaderDone: "Your ticket has been created",
      kioskStep5StatusWaiting: "Waiting for QR scan...",
      kioskStep5StatusWaitingDesc: "Scan the QR code with your phone. Your ticket will open automatically.",
      kioskStep5StatusSuccess: "QR Code Scanned Successfully! ✓",
      kioskStep5StatusSuccessDesc: "Ticket generated! Returning to start in 5 seconds...",
      kioskStep5LabelTicket: "Your Ticket",
      kioskStep5LabelPosition: "Position",
      kioskStep5LabelAhead: "Ahead",
      kioskStep5LabelDept: "Department",
      kioskStep5LabelService: "Service",
      kioskStep5Note: "Scan the QR code to open your ticket instantly.",
      kioskStep5ButtonCopy: "Copy ticket link",
      kioskStep5ButtonCancel: "Cancel & Start Over",
    },
    create: {
      id: 1,
      // General Branding
      institutionName: "MANUEL S. ENVERGA UNIVERSITY",
      institutionSubName: "FOUNDATION CANDELARIA INC",
      footerText: "© 2026 Manuel S. Enverga University Foundation - Candelaria Inc. All Rights Reserved.",
      developerCredits: "Developed by: Kim Lester Lubi Evangelista • Ronnel Maala",

      // Kiosk Step 1 (Department)
      kioskHeaderTitle: "OptiQueue - Optimize Your Flow",
      kioskSubheader: "Select a department to get started",
      kioskWelcomeText: "Welcome to the Manuel S. Enverga University Foundation Candelaria Inc. Electronic Queuing System",
      kioskFooterMessage: "We are committed to providing efficient and courteous service.",
      kioskStep1DevelopedByLabel: "Developed by:",
      kioskStep1RightsReservedText: "All Rights Reserved.",
      kioskStep1LoadingText: "Loading departments...",
      kioskStep1NoDeptsText: "No departments available",

      // Kiosk Step 2 (Service)
      kioskStep2Header: "Select Service",
      kioskStep2Subheader: "Please choose a service",
      kioskStep2DepartmentLabel: "Department",
      kioskStep2ButtonBack: "Back",
      kioskStep2LoadingText: "Loading services...",
      kioskStep2NoServicesText: "No services available for this department",

      // Kiosk Step 3 (Method)
      kioskStep3Header: "Select Method",
      kioskStep3Subheader: "Choose how you want to receive your ticket",
      kioskStep3PrintTitle: "Print Ticket",
      kioskStep3PrintDesc: "Get a physical paper ticket",
      kioskStep3MobileTitle: "Mobile Ticket",
      kioskStep3MobileDesc: "Scan QR to open ticket",
      kioskStep3Note: "Mobile ticket is created now and will open after scanning the QR code.",
      kioskStep3ButtonBack: "Back",
      kioskStep3JoinQueue: "You are about to join the",
      kioskStep3QueueIn: "queue in",
      kioskStep3PositionNote: "Your exact position will be shown on the ticket.",

      // Kiosk Step 4 (Print)
      kioskStep4Header: "Printing Ticket...",
      kioskStep4Subheader: "Please wait while we print your ticket",
      kioskStep4ButtonPrint: "Print Ticket",
      kioskStep4ButtonNew: "New Ticket",
      kioskStep4Note: "After the print dialog closes, the kiosk will return to the start.",
      kioskStep4ServiceLabel: "Service",
      kioskStep4TicketLabel: "Your Ticket Number",
      kioskStep4AheadLabel: "ahead",
      kioskStep4DeptLabel: "Department",
      kioskPrintableWaitingLabel: "Waiting ahead:",
      kioskPrintablePositionLabel: "Position in queue:",
      kioskPrintableTrackLabel: "Track your queue online: optiqueue.online/public-queue",

      // Kiosk Step 5 (Mobile)
      kioskStep5HeaderScan: "Ticket Created",
      kioskStep5SubheaderScan: "Scan the QR code below",
      kioskStep5HeaderDone: "Ticket Generated!",
      kioskStep5SubheaderDone: "Your ticket has been created",
      kioskStep5StatusWaiting: "Waiting for QR scan...",
      kioskStep5StatusWaitingDesc: "Scan the QR code with your phone. Your ticket will open automatically.",
      kioskStep5StatusSuccess: "QR Code Scanned Successfully! ✓",
      kioskStep5StatusSuccessDesc: "Ticket generated! Returning to start in 5 seconds...",
      kioskStep5LabelTicket: "Your Ticket",
      kioskStep5LabelPosition: "Position",
      kioskStep5LabelAhead: "Ahead",
      kioskStep5LabelDept: "Department",
      kioskStep5LabelService: "Service",
      kioskStep5Note: "Scan the QR code to open your ticket instantly.",
      kioskStep5ButtonCopy: "Copy ticket link",
      kioskStep5ButtonCancel: "Cancel & Start Over",
    },
  });

  console.log('LoginSettings updated:', settings);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import type { Article } from './richtext';

export const HELP: Article[] = [
  { slug: 'getting-started', title: 'Getting started', description: 'Find your way around EventToolbox in five minutes.', readMinutes: 3, tools: ['event-profit-calculator'], sections: [
    { body: ['EventToolbox works in your web browser on phones, tablets and computers. You can use the free tools straight away — no account or payment details needed.'] },
    { h: 'Three ways to start', body: ['- Open a tool from All Tools or search for it from the homepage.', '- Open My Dashboard and create an event project to keep everything for one event together.', '- Explore the optional demonstration project from the dashboard, then delete it when you are done.'] },
    { h: 'Free and premium', body: ['Free tools are marked Free. Premium tools need an active licence. Planned tools are shown as Planned and are not yet available.'] },
  ] },
  { slug: 'creating-an-event', title: 'Creating an event', description: 'Set up an event project and why it saves time.', readMinutes: 2, tools: [], sections: [
    { body: ['Go to My Dashboard → Create New Event. Only the event name is required; add dates, venue, capacity, ticket price and budget as you know them.'] },
    { h: 'Why use a project?', body: ['Details you enter once — such as ticket price, capacity and expected attendance — pre-fill compatible tools. When you change the ticket price, the event dashboard’s revenue and profit projections update automatically.'] },
    { h: 'Project actions', body: ['From the event workspace you can edit, duplicate, archive, reset, export or delete a project. Deleting and resetting ask for confirmation.'] },
  ] },
  { slug: 'using-calculators', title: 'Using calculators', description: 'Inputs, examples, results and saving.', readMinutes: 2, tools: ['break-even-calculator'], sections: [
    { body: ['Results update as you type. Use “Load example” to see a worked example, and “Reset” to clear back to defaults.'] },
    { h: 'Validation', body: ['If an input is impossible — for example more complimentary tickets than capacity — the tool explains what to change instead of showing a misleading result.'] },
    { h: 'Saving', body: ['Choose an event project at the top of the tool, then select “Save to event”. Next time you open the tool for that event, your inputs are restored.'] },
  ] },
  { slug: 'saving-projects', title: 'Saving event projects', description: 'How saving works and where data lives.', readMinutes: 2, tools: [], sections: [
    { body: ['Projects are saved in your browser using IndexedDB, a storage system built into modern browsers. Nothing is uploaded to our servers.'] },
    { h: 'Important', body: ['- Projects are stored on the current device and browser only.', '- They do not synchronise between devices.', '- Clearing browser data or using private browsing can remove them.', '- Export a backup regularly.'] },
  ] },
  { slug: 'creating-documents', title: 'Creating documents', description: 'Generate, edit and review event documents.', readMinutes: 3, tools: ['event-management-plan', 'complete-event-document-pack'], sections: [
    { body: ['Document tools use the details in your event project plus a short set of questions. Each section can be edited; your edits are saved with the project.'] },
    { h: 'Placeholders and review flags', body: ['Missing information appears as “[To be completed: …]”, and the tool lists every incomplete section. Legal, safety and compliance documents are starting-point templates and must be reviewed by an appropriately competent person.'] },
  ] },
  { slug: 'exporting-pdf', title: 'Exporting PDF files', description: 'Download results and documents as PDFs.', readMinutes: 1, tools: [], sections: [
    { body: ['Select Export → PDF on any tool or document. PDFs are created in your browser and downloaded directly. If nothing happens, check that your browser allows downloads from this site.'] },
  ] },
  { slug: 'exporting-excel', title: 'Exporting Excel and CSV files', description: 'Open your data in spreadsheet apps.', readMinutes: 1, tools: [], sections: [
    { body: ['Select Export → Excel (.xlsx) or CSV. Excel files contain one sheet per table. CSV opens in any spreadsheet app. Text that could be mistaken for a spreadsheet formula is made safe automatically.'] },
  ] },
  { slug: 'backing-up', title: 'Backing up projects', description: 'Keep a safe copy of your work.', readMinutes: 2, tools: [], sections: [
    { body: ['Go to Import & Export and choose “Export all projects”. You will download a .json backup file containing your projects and saved documents.'] },
    { h: 'Keep backups safe', body: ['Backups may contain confidential event information such as budgets and contact details. Store them somewhere secure.'] },
  ] },
  { slug: 'restoring', title: 'Restoring projects', description: 'Import a backup file.', readMinutes: 1, tools: [], sections: [
    { body: ['Go to Import & Export → Import backup and choose your file. The file is checked before anything is changed. If a project with the same ID exists, you can keep both or replace the existing one.'] },
  ] },
  { slug: 'moving-devices', title: 'Moving projects between devices', description: 'Use EventToolbox on more than one device.', readMinutes: 1, tools: [], sections: [
    { body: ['1. On the first device, export a backup.', '2. Move the file to the new device (for example by email to yourself or a cloud drive you trust).', '3. On the new device, import the backup and activate your licence key.'] },
  ] },
  { slug: 'purchasing', title: 'Purchasing premium access', description: 'How checkout and licence keys work.', readMinutes: 2, tools: [], sections: [
    { body: ['Choose a plan on the Pricing page. You are taken to Stripe’s secure checkout. After payment you return to EventToolbox, which verifies the payment with Stripe and shows your licence key once.'] },
    { h: 'Save your licence key', body: ['Copy it or download it as a text file and keep it somewhere safe, such as a password manager. You need it to activate premium on other devices.'] },
  ] },
  { slug: 'restoring-licence', title: 'Restoring a licence', description: 'Activate premium on a new device or browser.', readMinutes: 1, tools: [], sections: [
    { body: ['Go to Sign In / Restore Access and enter your licence key. If you have lost it, open Membership on any device that is still signed in to generate a new one, or contact support with your purchase email and receipt.'] },
  ] },
  { slug: 'membership-expiry', title: 'Understanding membership expiry', description: 'What happens when access ends.', readMinutes: 1, tools: [], sections: [
    { body: ['Event Pass access lasts 30 days from purchase and Professional lasts 12 months. Neither renews automatically. When access ends, premium tools are locked but your projects remain on your device and free tools keep working. You can buy again at any time.'] },
  ] },
  { slug: 'browser-storage', title: 'Troubleshooting browser storage', description: 'If projects do not save or disappear.', readMinutes: 2, tools: [], sections: [
    { body: ['- Private or incognito windows may not keep data after you close them.', '- Some browsers clear site data after a period of inactivity; regular backups protect you.', '- If storage is full, export a backup and delete old projects or saved documents.', '- If Settings shows storage as “temporary (memory only)”, your browser is blocking storage for this site; check privacy settings.'] },
  ] },
  { slug: 'financial-calculations', title: 'Understanding financial calculations', description: 'Fixed vs variable costs, VAT, fees and rounding.', readMinutes: 3, tools: ['event-profit-calculator', 'ticket-pricing-calculator'], sections: [
    { h: 'Fixed and variable costs', body: ['Fixed costs stay the same whatever the attendance. Variable costs scale with each attendee. Enter each cost once to avoid double counting.'] },
    { h: 'VAT and tax', body: ['Calculators only apply VAT where they ask for a rate. They do not decide whether VAT applies to you.'] },
    { h: 'Rounding', body: ['Calculations use full precision and amounts are rounded to the currency’s minor unit only for display. People and tickets are whole numbers; break-even always rounds up.'] },
    { h: 'Impossible results', body: ['When a result cannot be calculated — for example, break-even when each ticket loses money — the tool explains why rather than showing a misleading number.'] },
  ] },
  { slug: 'contacting-support', title: 'Contacting support', description: 'How to get help.', readMinutes: 1, tools: [], sections: [
    { body: ['Use the Contact page. For licence questions include your purchase email and the last four characters of your licence key if you have it. Never send us your full licence key, card details or backup files containing personal data.'] },
  ] },
];

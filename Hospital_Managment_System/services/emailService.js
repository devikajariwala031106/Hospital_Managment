/**
 * Email service placeholder
 * In production, integrate with Nodemailer, SendGrid, or similar
 */

/**
 * Send appointment confirmation email
 * @param {string} to - Recipient email
 * @param {Object} appointmentDetails
 */
const sendAppointmentConfirmation = async (to, appointmentDetails) => {
  // TODO: Integrate with real email service (e.g., Nodemailer + SMTP / SendGrid)
  console.log(`📧 [EMAIL] Appointment confirmation sent to: ${to}`);
  console.log(`   Details:`, appointmentDetails);
  return true;
};

/**
 * Send appointment cancellation email
 */
const sendAppointmentCancellation = async (to, appointmentDetails) => {
  console.log(`📧 [EMAIL] Appointment cancellation sent to: ${to}`);
  console.log(`   Details:`, appointmentDetails);
  return true;
};

/**
 * Send welcome email to new user
 */
const sendWelcomeEmail = async (to, name, role) => {
  console.log(`📧 [EMAIL] Welcome email sent to: ${to} | Name: ${name} | Role: ${role}`);
  return true;
};

/**
 * Send password reset email
 */
const sendPasswordResetEmail = async (to, resetToken) => {
  console.log(`📧 [EMAIL] Password reset link sent to: ${to}`);
  console.log(`   Token: ${resetToken}`);
  return true;
};

module.exports = {
  sendAppointmentConfirmation,
  sendAppointmentCancellation,
  sendWelcomeEmail,
  sendPasswordResetEmail,
};

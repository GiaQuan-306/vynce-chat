import { emailSender, resendClient } from "../lib/resend.js";
import { createWelcomeEmailTemplate } from "./emailTemplates.js";

export const sendWelcomeEmail = async (email, name, clientURL) => {
  const { data, error } = await resendClient.emails.send({
    from: `${emailSender.name} <${emailSender.email}>`,
    to: email,
    subject: "Welcome to Vynce",
    html: createWelcomeEmailTemplate(name, clientURL),
  });

  if (error) {
    console.error("Resend error:", error);
    throw new Error(error.message);
  }

  console.log("Email sent:", data);
};

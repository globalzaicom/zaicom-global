import { transporter } from "@/lib/nodemailer"
import { resend } from "@/lib/resend"
import { ReactNode } from "react";


interface EmailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  react?: ReactNode;
}

export const sendEmail = async (options: EmailOptions) => {
  await transporter.sendMail({
    from: process.env.SMTP_FROM_EMAIL,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text
  });
};

interface EmailParams {
  to: string[];
  subject: string;
  react?: ReactNode;
  text?: string;
}

export async function sendEmailResend({ to, subject, react, text }: EmailParams) {
  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'globalzaicom@gmail.com',
    to,
    subject,
    react,
    text
  });
}

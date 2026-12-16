import { resend } from "@/lib/resend"
import { ReactNode } from "react";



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

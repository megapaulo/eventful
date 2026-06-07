import nodemailer from 'nodemailer';
import { env } from '../config/env';

const transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.port === 465,
  auth: { user: env.smtp.user, pass: env.smtp.pass },
});

export const sendMail = async (to: string, subject: string, html: string): Promise<void> => {
  await transporter.sendMail({ from: env.smtp.from, to, subject, html });
};

export const reminderEmailHtml = (userName: string, eventTitle: string, eventDate: Date, daysLeft: number) => `
<div style="font-family:sans-serif;max-width:600px;margin:auto">
  <h2 style="color:#6C63FF">Event Reminder 🎉</h2>
  <p>Hi ${userName},</p>
  <p>Just a reminder that <strong>${eventTitle}</strong> is happening in <strong>${daysLeft} day${daysLeft === 1 ? '' : 's'}</strong>!</p>
  <p><strong>Date:</strong> ${eventDate.toLocaleString()}</p>
  <p>See you there!</p>
  <p style="color:#888;font-size:12px">— The Eventful Team</p>
</div>`;

export const ticketConfirmedEmailHtml = (userName: string, eventTitle: string, qrCode: string) => `
<div style="font-family:sans-serif;max-width:600px;margin:auto">
  <h2 style="color:#6C63FF">Your Ticket is Confirmed! 🎟️</h2>
  <p>Hi ${userName},</p>
  <p>Your ticket for <strong>${eventTitle}</strong> is confirmed. Present the QR code below at the venue.</p>
  <img src="${qrCode}" alt="QR Code" style="width:200px;height:200px" />
  <p style="color:#888;font-size:12px">— The Eventful Team</p>
</div>`;

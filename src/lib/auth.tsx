import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor, username, magicLink, emailOTP, admin as adminPlugin, lastLoginMethod, multiSession, openAPI } from "better-auth/plugins";
import { usernameSchema } from "@/lib/types/username";
import { EmailVerificationEmail, MagicLinkEmail, ResetPasswordEmail, ChangeEmailConfirmationEmail, PasswordChangedEmail, EmailChangedEmail, OtpEmail, NewDeviceEmail } from "@better-auth-ui/react/email"
import {sendEmailResend} from "@/lib/helpers/email";
import { admin, merchant, user, ac } from "@/lib/permissions/admin-permission";

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    appName: "Zaicom Global", // provide your app name. It'll be used as an issuer.
    trustedOrigins: [process.env.BETTER_AUTH_URL || "http://localhost:3000"],
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    user: {
        changeEmail: {
            enabled: true,
            sendChangeEmailConfirmation: async ({ user, newEmail, url, token }, request) => {

                await sendEmailResend({
                    to: [user.email],
                    subject: "Approve your email change",
                    react:<ChangeEmailConfirmationEmail
                        url={url}
                        currentEmail={user.email}
                        newEmail={newEmail}
                        appName="ZaiCom Global"
                    />
                })
            }
        }
    },
    account: {
        accountLinking: {
            enabled: true,
        }
    },
    emailAndPassword: {
        requireEmailVerification: true,
        enabled: true,
        revokeSessionsOnPasswordReset: true,
        onExistingUserSignUp: async ({ user }, request) => {
            await sendEmailResend({
                to: [user.email],
                subject: "Sign-up attempt with your email",
                text: "Someone tried to create an account using your email address. If this was you, try signing in instead. If not, you can safely ignore this email.",
            });
        },
        sendResetPassword: async ({ user, url, token }, request) => {

            await sendEmailResend({
                to: [user.email],
                subject: "Reset your password",
                react:<ResetPasswordEmail
                    url={url}
                    appName="ZaiCom Global"
                    logoURL={{
                        light: "/favicon-96x96.png",
                        dark: "/favicon-96x96-inverted.png"
                    }}
                    email={user.email}
                    expirationMinutes={60}
                    darkMode
                />
            })

        },
        onPasswordReset: async ({ user }, request) => {


            await sendEmailResend({
                to: [user.email],
                subject: "Password changed",
                react:<PasswordChangedEmail
                    email={user.email}
                    timestamp={new Date().toISOString()}
                    appName="ZaiCom Global"
                    supportEmail="support@zai.com"
                    secureAccountURL="https://zai.com/secure-account"
                    darkMode
                />
            })
        },
    },
    emailVerification: {
        sendOnSignUp: true,
        sendVerificationEmail: async ({ user, url, token }, request) => {


            await sendEmailResend({
                to: [user.email],
                subject: "Verify your email",
                react:<EmailVerificationEmail
                    url={url}
                    appName="ZaiCom Global"
                    email={user.email}
                    expirationMinutes={60}
                    darkMode
                />
            })

        },
        afterEmailVerification: async (user, request) => {
            await sendEmailResend({
                to: [user.email],
                subject: "Email verified",
                text: "Your email has been successfully verified. You can now log in to your account.",
            });
        }
    },
    advanced: {
        database: {
            joins: true,
        },
    },
    socialProviders: {
        google: {
            prompt: "select_account",
            clientId: process.env.GOOGLE_CLIENT_ID || "",
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
        },
    },
    plugins: [

        twoFactor(),
        username({
            usernameValidator: (username) => {
                return usernameSchema.safeParse(username).success; // Validate the username using the schema
            }
        }),
        magicLink({
            sendMagicLink: async ({ email, token, url, metadata }, ctx) => {


                await sendEmailResend({
                    to: [email],
                    subject: "Your Magic Link",
                    react:<MagicLinkEmail
                        url={url}
                        appName="ZaiCom Global"
                        email={email}
                        expirationMinutes={5}
                        darkMode
                    />
                })
            }
        }),
        emailOTP({
            sendVerificationOTP: async ({ email, otp, type }) => {


                await sendEmailResend({
                    to: [email],
                    subject: "Your verification code",
                    react:<OtpEmail
                        verificationCode={otp}
                        email={email}
                        appName="ZaiCom Global"

                        expirationMinutes={10}
                        darkMode
                    />
                })
            },

            changeEmail: {
                enabled: true,
                verifyCurrentEmail: true,
            },

        }),
        adminPlugin({
            ac,
            roles: { admin, merchant, user },
            defaultRole: "user"
        }),
        lastLoginMethod(),
        multiSession(),
        openAPI(),
        nextCookies(),
    ],
});
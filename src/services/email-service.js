import http from "@/utils/http";

// Practice email (SMTP) settings (/v1/email). Each returns the body.
export const getEmailSettings = () => http().get("/email/settings");
export const saveEmailSettings = (data) => http().put("/email/settings", data);
export const removeEmailSettings = () => http().delete("/email/settings");
export const sendTestEmail = (to) => http().post("/email/test", { to });

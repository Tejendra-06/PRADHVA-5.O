// Shared by the sign-in button and the server.
export const COLLEGE_DOMAIN = "iiitkottayam.ac.in";

export const isCollegeEmail = (email: string) => email.toLowerCase().endsWith(`@${COLLEGE_DOMAIN}`);

import { toast } from "@/lib/toast";

// New patients get a random password from the API, returned only once.
// Keep the toast open until staff dismiss it so they can hand it over.
export function showPatientCredentials(response) {
  const password = response?.temporary_password;
  const username = response?.user?.username;
  if (!password || !username) return false;
  toast.success("Patient created", {
    description: `Username: ${username} · Temporary password: ${password}`,
    duration: Infinity,
    closeButton: true,
  });
  return true;
}

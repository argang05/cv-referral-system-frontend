// pages/api/referrals/ijp.js
import axios from "axios";

const BACKEND_DOMAIN = process.env.BACKEND_DOMAIN?.replace(/\/+$/, "");

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!BACKEND_DOMAIN) {
    return res.status(500).json({ error: "Backend configuration is missing." });
  }

  const { job_id, candidate_name, candidate_type, cv_url, on_behalf_of_name } = req.body || {};

  if (!job_id || !candidate_name || !candidate_type || !cv_url) {
    return res.status(400).json({ error: "Job ID, candidate name, candidate type and CV are required." });
  }

  // Optional plain-text name. No employee lookup or authentication required.
  if (on_behalf_of_name != null && typeof on_behalf_of_name !== "string") {
    return res.status(400).json({ error: "On-behalf name must be a text value." });
  }

  const onBehalfName = (on_behalf_of_name || "").trim();
  if (onBehalfName.length > 150) {
    return res.status(400).json({ error: "On-behalf name cannot exceed 150 characters." });
  }

  const payload = { ...req.body, on_behalf_of_name: onBehalfName };

  // Forward authentication credentials of the logged-in employee only.
  const headers = { "Content-Type": "application/json" };
  if (req.headers.cookie) headers.Cookie = req.headers.cookie;
  if (req.headers.authorization) headers.Authorization = req.headers.authorization;

  try {
    const backendRes = await axios.post(
      `${BACKEND_DOMAIN}/api/referrals/ijp/`,
      payload,
      { headers, timeout: 30000 }
    );
    return res.status(backendRes.status).json(backendRes.data);
  } catch (err) {
    console.error("IJP referral submission error:", err.response?.data || err.message);
    if (err.response) {
      return res.status(err.response.status).json(err.response.data || { error: "Failed to submit IJP referral." });
    }
    if (err.code === "ECONNABORTED") {
      return res.status(504).json({ error: "Backend request timed out. Please try again." });
    }
    return res.status(500).json({ error: "Failed to submit IJP referral." });
  }
}
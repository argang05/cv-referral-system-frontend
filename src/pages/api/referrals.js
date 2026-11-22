// pages/api/referrals.js
import axios from 'axios';

const BACKEND_DOMAIN = process.env.BACKEND_DOMAIN?.replace(/\/+$/, '');
const REQUEST_TIMEOUT = 30000;

// ==========================================================
// HELPERS
// ==========================================================

function getBackendHeaders(req) {
  const headers = { 'Content-Type': 'application/json' };

  // Forward authentication credentials of the logged-in employee.
  if (req.headers.cookie) headers.Cookie = req.headers.cookie;
  if (req.headers.authorization) headers.Authorization = req.headers.authorization;

  return headers;
}

function normalizeOnBehalfName(value) {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'string') throw new Error('On-behalf name must be a text value.');

  const name = value.trim();
  if (name.length > 150) throw new Error('On-behalf name cannot exceed 150 characters.');
  return name;
}

function handleBackendError(res, error, fallback, label) {
  console.error(label, error.response?.data || error.message);

  if (error.response) {
    return res.status(error.response.status).json(error.response.data || { error: fallback });
  }
  if (error.code === 'ECONNABORTED') {
    return res.status(504).json({ error: 'Backend request timed out. Please try again.' });
  }
  return res.status(500).json({ error: fallback });
}

// ==========================================================
// MAIN API HANDLER
// ==========================================================

export default async function handler(req, res) {
  if (!BACKEND_DOMAIN) {
    return res.status(500).json({ error: 'Backend configuration is missing.' });
  }

  const headers = getBackendHeaders(req);
  const config = { headers, timeout: REQUEST_TIMEOUT };

  // ========================================================
  // GET: FETCH EMPLOYEE REFERRALS
  // ========================================================

  if (req.method === 'GET') {
    const { emp_id } = req.query;
    if (!emp_id) return res.status(400).json({ error: 'emp_id is required.' });

    try {
      const backendRes = await axios.get(`${BACKEND_DOMAIN}/api/referrals/my/`, {
        ...config,
        params: { emp_id }
      });
      return res.status(backendRes.status).json(backendRes.data);
    } catch (error) {
      return handleBackendError(res, error, 'Failed to load referrals.', 'Fetch referrals error:');
    }
  }

  // ========================================================
  // POST: SUBMIT NEW REFERRAL
  // ========================================================

  if (req.method === 'POST') {
    const payload = { ...(req.body || {}) };

    try {
      // The on-behalf name is optional plain text, not an employee account.
      payload.on_behalf_of_name = normalizeOnBehalfName(payload.on_behalf_of_name);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }

    try {
      const backendRes = await axios.post(`${BACKEND_DOMAIN}/api/referrals/`, payload, config);
      return res.status(backendRes.status).json(backendRes.data);
    } catch (error) {
      return handleBackendError(res, error, 'Failed to submit referral.', 'Referral submit error:');
    }
  }

  // ========================================================
  // PUT: UPDATE EXISTING REFERRAL
  // ========================================================

  if (req.method === 'PUT') {
    const {
      referral_id, emp_id, candidate_name, candidate_type, candidate_email,
      candidate_phone, additional_comment, cv_url, referral_reason_type,
      on_behalf_of_name
    } = req.body || {};

    if (!referral_id) return res.status(400).json({ error: 'Missing referral_id.' });

    const payload = {
      emp_id, candidate_name, candidate_type, candidate_email, candidate_phone,
      additional_comment, cv_url, referral_reason_type
    };

    // Include the field only when supplied, preserving older edit forms.
    if (on_behalf_of_name !== undefined) {
      try {
        payload.on_behalf_of_name = normalizeOnBehalfName(on_behalf_of_name);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }
    }

    try {
      const backendRes = await axios.put(
        `${BACKEND_DOMAIN}/api/referrals/${encodeURIComponent(referral_id)}/update/`,
        payload,
        config
      );
      return res.status(backendRes.status).json(backendRes.data);
    } catch (error) {
      return handleBackendError(res, error, 'Update failed.', 'Update referral error:');
    }
  }

  // ========================================================
  // DELETE: DELETE EXISTING REFERRAL
  // ========================================================

  if (req.method === 'DELETE') {
    const { referralId, emp_id } = req.body || {};
    if (!referralId || !emp_id) {
      return res.status(400).json({ error: 'Missing referralId or emp_id.' });
    }

    try {
      await axios.delete(
        `${BACKEND_DOMAIN}/api/referrals/${encodeURIComponent(referralId)}/delete/`,
        { ...config, params: { emp_id } }
      );
      return res.status(204).end();
    } catch (error) {
      return handleBackendError(res, error, 'Delete failed.', 'Delete referral error:');
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
  return res.status(405).json({ error: 'Method not allowed.' });
}
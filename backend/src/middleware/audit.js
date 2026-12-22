import { AuditLog } from '../models/AuditLog.js';

export function auditActivity(action, { conflictsOnly = false } = {}) {
  return (req, res, next) => {
    const actor = req.user.username;

    res.once('finish', () => {
      const status = res.statusCode;
      const succeeded = status >= 200 && status < 300;
      if (status !== 409 && (conflictsOnly || !succeeded)) return;

      // Record the final HTTP outcome, including conflicts sent directly by controllers.
      AuditLog.create({ action, actor, status }).catch(() => {
        console.error(`Could not record audit event for ${action} (${status}).`);
      });
    });

    next();
  };
}

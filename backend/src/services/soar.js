const fs = require('fs');
const path = require('path');
const PlaybookExecution = require('../models/PlaybookExecution');
const Incident = require('../models/Incident');

/**
 * Execute a SOAR playbook
 * @param {string} playbookName - Name of the playbook to execute
 * @param {Object} context - Context data (scanRecord, user, etc.)
 * @returns {Promise<Object>} - Execution result
 */
async function executePlaybook(playbookName, context) {
  const startTime = Date.now();
  
  try {
    // Load playbook configuration
    const playbookPath = path.join(__dirname, '../playbooks', `${playbookName}.json`);
    
    if (!fs.existsSync(playbookPath)) {
      throw new Error(`Playbook not found: ${playbookName}`);
    }

    const playbook = JSON.parse(fs.readFileSync(playbookPath, 'utf8'));
    
    // Execute actions sequentially
    const actionResults = [];
    let successCount = 0;
    let failCount = 0;

    for (const action of playbook.actions) {
      try {
        const result = await executeAction(action, context);
        actionResults.push({
          type: action.type,
          status: 'success',
          result: result,
          executedAt: new Date()
        });
        successCount++;
      } catch (error) {
        console.error(`Action ${action.type} failed:`, error.message);
        actionResults.push({
          type: action.type,
          status: 'failed',
          error: error.message,
          executedAt: new Date()
        });
        failCount++;
      }
    }

    // Determine overall status
    let overallStatus;
    if (failCount === 0) {
      overallStatus = 'completed';
    } else if (successCount > 0) {
      overallStatus = 'partial';
    } else {
      overallStatus = 'failed';
    }

    // Log execution to database
    const execution = await PlaybookExecution.create({
      playbookName,
      triggeredBy: context.scanRecord._id,
      executedAt: new Date(),
      actions: actionResults,
      overallStatus,
      duration: Date.now() - startTime
    });

    return {
      success: overallStatus !== 'failed',
      executionId: execution._id,
      overallStatus,
      actionsExecuted: actionResults.length,
      successCount,
      failCount
    };

  } catch (error) {
    console.error(`Playbook execution failed:`, error.message);
    throw error;
  }
}

/**
 * Execute a single playbook action
 * @param {Object} action - Action configuration
 * @param {Object} context - Context data
 * @returns {Promise<any>} - Action result
 */
async function executeAction(action, context) {
  const { type, params } = action;

  switch (type) {
    case 'log_incident':
      return await logIncident(params, context);
    
    case 'send_notification':
      return await sendNotification(params, context);
    
    case 'quarantine_metadata':
      return await quarantineMetadata(params, context);
    
    case 'update_cache':
      return await updateCache(params, context);
    
    case 'block_ip':
      return await blockIp(params, context);
    
    default:
      throw new Error(`Unknown action type: ${type}`);
  }
}

/**
 * Log incident to database
 */
async function logIncident(params, context) {
  const incident = await Incident.create({
    scanId: context.scanRecord._id,
    severity: params.severity || 'medium',
    status: 'open',
    notes: `Automated incident from playbook execution`
  });
  return { incidentId: incident._id };
}

/**
 * Send notification (console log for MVP, extensible to email/Slack)
 */
async function sendNotification(params, context) {
  const message = `ALERT: High-risk phishing detected - Score: ${context.scanRecord.finalScore}, IP: ${context.scanRecord.senderIp}`;
  console.log(`[NOTIFICATION] ${message}`);
  // TODO: Implement actual notification (email, Slack, etc.)
  return { message, channel: params.channel };
}

/**
 * Quarantine email metadata (copy to quarantine collection)
 */
async function quarantineMetadata(params, context) {
  // Metadata is already in ScanHistory with status='QUARANTINED'
  // This action could copy to a separate collection if needed
  return { quarantined: true, scanId: context.scanRecord._id };
}

/**
 * Update threat intelligence cache
 */
async function updateCache(params, context) {
  // Simple in-memory cache for MVP
  // TODO: Implement Redis or persistent cache
  const key = params.key;
  const value = params.value.replace('${context.senderIp}', context.scanRecord.senderIp);
  console.log(`[CACHE UPDATE] ${key}: ${value}`);
  return { key, value };
}

/**
 * Block IP address (add to blocklist)
 */
async function blockIp(params, context) {
  // TODO: Implement IP blocklist collection
  console.log(`[BLOCK IP] ${context.scanRecord.senderIp}`);
  return { blocked: true, ip: context.scanRecord.senderIp };
}

/**
 * Check if playbook should be triggered
 * @param {Object} scanResult - Scan result data
 * @param {string} playbookName - Playbook name
 * @returns {boolean} - True if should trigger
 */
function shouldTriggerPlaybook(scanResult, playbookName) {
  if (playbookName === 'high-risk-phishing') {
    return scanResult.finalScore > 80 && scanResult.verdict === 'Phishing';
  }
  return false;
}

module.exports = {
  executePlaybook,
  shouldTriggerPlaybook
};

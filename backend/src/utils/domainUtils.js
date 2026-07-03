/**
 * Extract domain from email address
 * @param {string} emailAddress - Email address (e.g., "user@example.com")
 * @returns {string|null} - Domain (e.g., "example.com") or null if invalid
 */
function extractDomainFromEmail(emailAddress) {
  if (!emailAddress || !emailAddress.trim()) {
    return null;
  }
  
  const parts = emailAddress.split('@');
  if (parts.length < 2) {
    return null;
  }
  
  const domain = parts[1].trim().toLowerCase();
  
  // Basic validation: must contain dot and be reasonable length
  if (domain.includes('.') && domain.length > 3) {
    return domain;
  }
  
  return null;
}

/**
 * Check if domain is whitelisted
 * @param {string} domain - Domain to check
 * @param {Model} WhitelistModel - Mongoose Whitelist model
 * @returns {Promise<boolean>} - True if whitelisted
 */
async function checkWhitelist(domain, WhitelistModel) {
  if (!domain) {
    return false;
  }
  
  const whitelistEntry = await WhitelistModel.findOne({ 
    domain: domain.toLowerCase() 
  });
  
  return whitelistEntry !== null;
}

module.exports = {
  extractDomainFromEmail,
  checkWhitelist
};

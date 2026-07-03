const axios = require('axios');

// In-memory cache for IP reputation data
const ipCache = new Map();
const CACHE_TTL = 3600000; // 1 hour in milliseconds

/**
 * Check IP reputation using AbuseIPDB API
 * @param {string} ip - IP address to check
 * @returns {Promise<Object>} - Reputation data
 */
async function checkIpReputation(ip) {
  if (!ip) {
    return {
      ipStatus: 'unknown',
      threatType: '',
      threatLevel: '',
      threatSource: '',
      details: {}
    };
  }

  // Check cache first
  const cached = ipCache.get(ip);
  if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
    return cached.data;
  }

  const apiKey = process.env.ABUSEIPDB_API_KEY;
  if (!apiKey) {
    console.error('AbuseIPDB API key not configured');
    return {
      ipStatus: 'unknown',
      threatType: '',
      threatLevel: '',
      threatSource: '',
      details: {}
    };
  }

  try {
    const response = await axios.get('https://api.abuseipdb.com/api/v2/check', {
      params: {
        ipAddress: ip,
        maxAgeInDays: 90
      },
      headers: {
        'Key': apiKey,
        'Accept': 'application/json'
      },
      timeout: 15000  // 15 second timeout
    });

    const data = response.data.data;
    const abuseScore = data.abuseConfidenceScore;

    // Interpret score
    const result = {
      ipStatus: abuseScore > 50 ? 'blocked' : 'safe',
      threatType: abuseScore > 50 ? 'malicious_ip' : '',
      threatLevel: abuseScore > 50 ? 'high' : 'low',
      threatSource: 'AbuseIPDB',
      details: {
        abuseConfidenceScore: abuseScore,
        usageType: data.usageType,
        isp: data.isp,
        domain: data.domain,
        countryCode: data.countryCode,
        isWhitelisted: data.isWhitelisted,
        totalReports: data.totalReports
      }
    };

    // Cache the result
    ipCache.set(ip, {
      data: result,
      timestamp: Date.now()
    });

    return result;

  } catch (error) {
    console.error('AbuseIPDB API error:', error.message);
    
    // Check if we have cached data (even if expired)
    const cached = ipCache.get(ip);
    if (cached) {
      return cached.data;
    }

    // Return unknown status
    return {
      ipStatus: 'unknown',
      threatType: '',
      threatLevel: '',
      threatSource: '',
      details: { error: error.message }
    };
  }
}

module.exports = {
  checkIpReputation
};

import CryptoJS from 'crypto-js';

// Encrypt string with AES-256
export const encryptData = (dataBase64, password, expiryMs, originalName, mimeType) => {
  // Use AES for payload
  const encrypted = CryptoJS.AES.encrypt(dataBase64, password).toString();
  
  // Package it with metadata (auto-delete functionality and file metadata)
  const payload = {
    exp: expiryMs > 0 ? Date.now() + expiryMs : null,
    v: 1, // version
    data: encrypted,
    name: originalName,
    mimeType: mimeType || 'application/octet-stream',
  };
  
  return JSON.stringify(payload);
};

// Decrypt string with AES-256
export const decryptData = (jsonPayload, password) => {
  try {
    const payload = JSON.parse(jsonPayload);
    
    // Check expiry
    if (payload.exp && Date.now() > payload.exp) {
      throw new Error('FILE_EXPIRED');
    }
    
    // Decrypt
    const decryptedBytes = CryptoJS.AES.decrypt(payload.data, password);
    const decryptedBase64 = decryptedBytes.toString(CryptoJS.enc.Utf8);
    
    if (!decryptedBase64) {
      throw new Error('WRONG_PASSWORD');
    }
    
    return {
      base64: decryptedBase64,
      name: payload.name,
      mimeType: payload.mimeType
    };
  } catch (err) {
    if (err.message === 'FILE_EXPIRED' || err.message === 'WRONG_PASSWORD') {
      throw err;
    }
    throw new Error('INVALID_FORMAT');
  }
};

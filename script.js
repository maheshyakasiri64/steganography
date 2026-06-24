// Web Cryptography and Local Steganography Suite - StegoLab
const MAGIC = new Uint8Array([83, 84, 69, 71]); // "STEG"
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const MB = 1024 * 1024;
const UPLOAD_LIMIT_BYTES = 20 * MB;
const IMAGE_FILE_MARKER = new Uint8Array([83, 84, 71, 70]); // "STGF"

// System State
const state = {
  activeTab: "overview",
  
  // Image Text States
  imgTextCover: null,
  imgTextExtract: null,
  imgTextEncodedUrl: null,
  
  // Image File States
  imgFileCover: null,
  imgFilePayload: null,
  imgFileExtract: null,
  imgFileEncodedUrl: null,
  extractedFile: null, // Holds decrypted/extracted file data
  
  // Audio States
  audioCover: null,
  audioExtract: null,
  audioEncodedUrl: null,
  
  // Video States
  videoFile: null,
  videoExtractFile: null,
  videoTestBits: null
};

// UI Elements Map
const els = {
  // Navigation
  menuItems: document.querySelectorAll(".menu-item"),
  tabViews: document.querySelectorAll(".tab-view"),
  pageTitle: document.getElementById("page-title"),
  browserInfo: document.getElementById("browser-info"),
  mobileToggle: document.getElementById("mobile-sidebar-toggle"),
  sidebar: document.querySelector(".app-sidebar"),
  
  // Image Text
  imgTextIn: document.getElementById("img-text-input"),
  imgTextDrop: document.getElementById("img-text-drop-zone"),
  imgTextPrev: document.getElementById("img-text-preview"),
  imgTextPrevContainer: document.getElementById("img-text-preview-container"),
  imgTextMeta: document.getElementById("img-text-meta"),
  imgTextEncrypt: document.getElementById("img-text-encrypt-toggle"),
  imgTextCryptoInputs: document.getElementById("img-text-crypto-inputs"),
  imgTextPassword: document.getElementById("img-text-password"),
  imgTextMessage: document.getElementById("img-text-message"),
  imgTextProgress: document.getElementById("img-text-capacity-progress"),
  imgTextMessageSize: document.getElementById("img-text-message-size"),
  imgTextCapacityTotal: document.getElementById("img-text-capacity-total"),
  imgTextEncodeBtn: document.getElementById("img-text-encode-btn"),
  imgTextResultCard: document.getElementById("img-text-result-card"),
  imgTextEncodedPrev: document.getElementById("img-text-encoded-preview"),
  imgTextDownload: document.getElementById("img-text-download"),
  imgTextEncodeFeedback: document.getElementById("img-text-encode-feedback"),
  
  imgTextExtractIn: document.getElementById("img-text-extract-input"),
  imgTextExtractDrop: document.getElementById("img-text-extract-drop"),
  imgTextExtractPrev: document.getElementById("img-text-extract-preview"),
  imgTextExtractPrevContainer: document.getElementById("img-text-extract-preview-container"),
  imgTextExtractPassword: document.getElementById("img-text-extract-password"),
  imgTextDecodeBtn: document.getElementById("img-text-decode-btn"),
  imgTextDecodeFeedback: document.getElementById("img-text-decode-feedback"),
  imgTextExtractedMessage: document.getElementById("img-text-extracted-message"),

  // Image File
  imgFileCoverIn: document.getElementById("img-file-cover-input"),
  imgFileCoverDrop: document.getElementById("img-file-cover-drop"),
  imgFileCoverPrev: document.getElementById("img-file-cover-preview"),
  imgFileCoverPrevContainer: document.getElementById("img-file-cover-preview-container"),
  imgFileMeta: document.getElementById("img-file-meta"),
  imgFilePayloadIn: document.getElementById("img-file-payload-input"),
  imgFilePayloadDrop: document.getElementById("img-file-payload-drop"),
  imgFileSelectedName: document.getElementById("img-file-selected-name"),
  imgFileEncrypt: document.getElementById("img-file-encrypt-toggle"),
  imgFileCryptoInputs: document.getElementById("img-file-crypto-inputs"),
  imgFilePassword: document.getElementById("img-file-password"),
  imgFileProgress: document.getElementById("img-file-capacity-progress"),
  imgFilePayloadSize: document.getElementById("img-file-payload-size"),
  imgFileCapacityTotal: document.getElementById("img-file-capacity-total"),
  imgFileEncodeBtn: document.getElementById("img-file-encode-btn"),
  imgFileResultCard: document.getElementById("img-file-result-card"),
  imgFileEncodedPrev: document.getElementById("img-file-encoded-preview"),
  imgFileDownload: document.getElementById("img-file-download"),
  imgFileEncodeFeedback: document.getElementById("img-file-encode-feedback"),
  
  imgFileExtractIn: document.getElementById("img-file-extract-input"),
  imgFileExtractDrop: document.getElementById("img-file-extract-drop"),
  imgFileExtractPrev: document.getElementById("img-file-extract-preview"),
  imgFileExtractPrevContainer: document.getElementById("img-file-extract-preview-container"),
  imgFileExtractPassword: document.getElementById("img-file-extract-password"),
  imgFileDecodeBtn: document.getElementById("img-file-decode-btn"),
  imgFileDecodeFeedback: document.getElementById("img-file-decode-feedback"),
  extractedFileBox: document.getElementById("extracted-file-box"),
  extractedFileName: document.getElementById("extracted-file-name"),
  extractedFileMeta: document.getElementById("extracted-file-meta"),
  imgFileDownloadExtracted: document.getElementById("img-file-download-extracted"),

  // Audio LSB
  audioIn: document.getElementById("audio-input"),
  audioDrop: document.getElementById("audio-drop-zone"),
  audioInfoBox: document.getElementById("audio-info-box"),
  audioChannels: document.getElementById("audio-channels"),
  audioRate: document.getElementById("audio-rate"),
  audioBits: document.getElementById("audio-bits"),
  audioSamples: document.getElementById("audio-samples"),
  audioCapacity: document.getElementById("audio-capacity"),
  audioPlayerOriginal: document.getElementById("audio-player-original"),
  audioEncrypt: document.getElementById("audio-encrypt-toggle"),
  audioCryptoInputs: document.getElementById("audio-crypto-inputs"),
  audioPassword: document.getElementById("audio-password"),
  audioMessage: document.getElementById("audio-message"),
  audioProgress: document.getElementById("audio-capacity-progress"),
  audioMessageSize: document.getElementById("audio-message-size"),
  audioCapacityTotal: document.getElementById("audio-capacity-total"),
  audioEncodeBtn: document.getElementById("audio-encode-btn"),
  audioResultCard: document.getElementById("audio-result-card"),
  audioPlayerEncoded: document.getElementById("audio-player-encoded"),
  audioDownload: document.getElementById("audio-download"),
  audioEncodeFeedback: document.getElementById("audio-encode-feedback"),

  audioExtractIn: document.getElementById("audio-extract-input"),
  audioExtractDrop: document.getElementById("audio-extract-drop"),
  audioExtractPassword: document.getElementById("audio-extract-password"),
  audioDecodeBtn: document.getElementById("audio-decode-btn"),
  audioExtractFeedback: document.getElementById("audio-extract-feedback"),
  audioExtractedMessage: document.getElementById("audio-extracted-message"),

  // Video Steganography - elements accessed via getElementById() in initVideoTool
  // (No static els references needed; video section uses dynamic lookup)
};


// ==========================================
// 1. Web Cryptography Subsystem (AES-GCM-256)
// ==========================================

async function deriveKey(password, salt) {
  const passwordBytes = encoder.encode(password);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    passwordBytes,
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 200000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptData(plaintextBytes, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveKey(password, salt);
  const ciphertextBuffer = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv
    },
    aesKey,
    plaintextBytes
  );
  const ciphertext = new Uint8Array(ciphertextBuffer);
  
  // Combine salt, iv, and ciphertext
  const encryptedBlock = new Uint8Array(salt.length + iv.length + ciphertext.length);
  encryptedBlock.set(salt, 0);
  encryptedBlock.set(iv, salt.length);
  encryptedBlock.set(ciphertext, salt.length + iv.length);
  return encryptedBlock;
}

async function decryptData(encryptedBlock, password) {
  if (encryptedBlock.length < 28) {
    throw new Error("Encrypted payload data is corrupted.");
  }
  const salt = encryptedBlock.subarray(0, 16);
  const iv = encryptedBlock.subarray(16, 28);
  const ciphertext = encryptedBlock.subarray(28);
  
  const aesKey = await deriveKey(password, salt);
  try {
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv
      },
      aesKey,
      ciphertext
    );
    return new Uint8Array(decryptedBuffer);
  } catch (e) {
    throw new Error("Decryption failed. Incorrect password or data corruption.");
  }
}

// ==========================================
// 2. Packet Packaging Logic (V1 & V2)
// ==========================================

async function createV2Packet(payloadBytes, payloadType, password) {
  let isEncrypted = 0;
  let finalBytes = payloadBytes;
  
  if (password) {
    isEncrypted = 1;
    finalBytes = await encryptData(payloadBytes, password);
  }
  
  const packet = new Uint8Array(11 + finalBytes.length);
  packet.set(MAGIC, 0);
  packet[4] = 2; // version 2
  packet[5] = isEncrypted; // flags (bit 0 = encrypted)
  packet[6] = payloadType; // 1 = text, 2 = file
  packet[7] = (finalBytes.length >>> 24) & 255;
  packet[8] = (finalBytes.length >>> 16) & 255;
  packet[9] = (finalBytes.length >>> 8) & 255;
  packet[10] = finalBytes.length & 255;
  packet.set(finalBytes, 11);
  return packet;
}

async function parsePacket(packetBytes, password) {
  if (packetBytes.length < 9) {
    throw new Error("StegoLab packet data is incomplete.");
  }
  
  const hasMagic = MAGIC.every((byte, idx) => packetBytes[idx] === byte);
  if (!hasMagic) {
    throw new Error("No StegoLab header found in data.");
  }
  
  const version = packetBytes[4];
  
  if (version === 1) {
    // V1 legacy packet
    const size = (packetBytes[5] << 24) | (packetBytes[6] << 16) | (packetBytes[7] << 8) | packetBytes[8];
    if (size > packetBytes.length - 9) {
      throw new Error("Legacy payload data is corrupted.");
    }
    const payload = packetBytes.subarray(9, 9 + size);
    return {
      version: 1,
      encrypted: false,
      payloadType: 1, // text
      payloadBytes: payload
    };
  } else if (version === 2) {
    if (packetBytes.length < 11) {
      throw new Error("Version 2 packet data is incomplete.");
    }
    const flags = packetBytes[5];
    const payloadType = packetBytes[6];
    const size = (packetBytes[7] << 24) | (packetBytes[8] << 16) | (packetBytes[9] << 8) | packetBytes[10];
    
    if (size > packetBytes.length - 11) {
      throw new Error("StegoLab payload data is corrupted.");
    }
    
    let payload = packetBytes.subarray(11, 11 + size);
    const isEncrypted = flags & 1;
    
    if (isEncrypted) {
      if (!password) {
        throw new Error("PasswordRequired");
      }
      payload = await decryptData(payload, password);
    }
    
    return {
      version: 2,
      encrypted: !!isEncrypted,
      payloadType: payloadType,
      payloadBytes: payload
    };
  } else {
    throw new Error(`Unsupported packet version: ${version}`);
  }
}

// ==========================================
// 3. File Payload Serialization (2-byte fields)
// ==========================================

function serializeFilePayload(filename, mimeType, fileBytes) {
  const filenameBytes = encoder.encode(filename);
  const mimeBytes = encoder.encode(mimeType);
  
  const buffer = new Uint8Array(4 + filenameBytes.length + mimeBytes.length + fileBytes.length);
  
  // Filename length (16-bit)
  buffer[0] = (filenameBytes.length >> 8) & 255;
  buffer[1] = filenameBytes.length & 255;
  buffer.set(filenameBytes, 2);
  
  // MIME length (16-bit)
  const mimeOffset = 2 + filenameBytes.length;
  buffer[mimeOffset] = (mimeBytes.length >> 8) & 255;
  buffer[mimeOffset + 1] = mimeBytes.length & 255;
  buffer.set(mimeBytes, mimeOffset + 2);
  
  // File bytes
  const fileOffset = mimeOffset + 2 + mimeBytes.length;
  buffer.set(fileBytes, fileOffset);
  return buffer;
}

function deserializeFilePayload(payloadBytes) {
  if (payloadBytes.length < 4) {
    throw new Error("Invalid file payload size.");
  }
  
  const filenameLength = (payloadBytes[0] << 8) | payloadBytes[1];
  if (2 + filenameLength > payloadBytes.length) {
    throw new Error("Corrupted file payload name field.");
  }
  const filename = decoder.decode(payloadBytes.subarray(2, 2 + filenameLength));
  
  const mimeOffset = 2 + filenameLength;
  if (mimeOffset + 2 > payloadBytes.length) {
    throw new Error("Corrupted file payload MIME field.");
  }
  const mimeLength = (payloadBytes[mimeOffset] << 8) | payloadBytes[mimeOffset + 1];
  if (mimeOffset + 2 + mimeLength > payloadBytes.length) {
    throw new Error("Corrupted file payload MIME field.");
  }
  const mimeType = decoder.decode(payloadBytes.subarray(mimeOffset + 2, mimeOffset + 2 + mimeLength));
  
  const fileOffset = mimeOffset + 2 + mimeLength;
  const fileBytes = payloadBytes.subarray(fileOffset);
  return { filename, mimeType, fileBytes };
}

// ==========================================
// 4. Utility Functions
// ==========================================

function bytesToFriendlySize(bytes) {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileBaseName(filename, fallback = "download") {
  const cleanName = (filename || fallback).split(/[/\\]/).pop() || fallback;
  const dotIndex = cleanName.lastIndexOf(".");
  return dotIndex > 0 ? cleanName.slice(0, dotIndex) : cleanName;
}

function getPngDownloadName(filename) {
  return `${getFileBaseName(filename, "encoded-image")}.png`;
}

function assertUploadLimit(file, label = "File") {
  if (!file) {
    throw new Error(`${label} is required.`);
  }

  if (file.size > UPLOAD_LIMIT_BYTES) {
    throw new Error(`${label} exceeds the ${bytesToFriendlySize(UPLOAD_LIMIT_BYTES)} upload limit.`);
  }
}

function canvasToBlob(canvas, type = "image/png") {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not create output image."));
      }
    }, type);
  });
}

function markerMatches(data, offset, marker) {
  return marker.every((byte, index) => data[offset + index] === byte);
}

function appendPacketWithMarker(carrierBytes, packet, marker) {
  const footer = new Uint8Array(4);
  footer[0] = (packet.length >>> 24) & 255;
  footer[1] = (packet.length >>> 16) & 255;
  footer[2] = (packet.length >>> 8) & 255;
  footer[3] = packet.length & 255;

  const output = new Uint8Array(carrierBytes.length + packet.length + marker.length + footer.length);
  output.set(carrierBytes, 0);
  output.set(packet, carrierBytes.length);
  output.set(marker, carrierBytes.length + packet.length);
  output.set(footer, carrierBytes.length + packet.length + marker.length);
  return output;
}

async function readAppendedPacketFromFile(file, marker) {
  if (!file) return null;

  const data = new Uint8Array(await file.arrayBuffer());
  const footerLength = marker.length + 4;
  if (data.length < footerLength) return null;

  const markerOffset = data.length - footerLength;
  if (!markerMatches(data, markerOffset, marker)) return null;

  const lengthOffset = markerOffset + marker.length;
  const packetLength =
    (data[lengthOffset] << 24) |
    (data[lengthOffset + 1] << 16) |
    (data[lengthOffset + 2] << 8) |
    data[lengthOffset + 3];

  const packetStart = markerOffset - packetLength;
  if (packetLength <= 0 || packetStart < 0) {
    throw new Error("StegoLab image file payload appears corrupted or truncated.");
  }

  return data.subarray(packetStart, markerOffset);
}

function getCapacityBytes(width, height) {
  // LSB across 3 channels (RGB) per pixel minus version 2 header size (11 bytes)
  return Math.max(0, Math.floor((width * height * 3) / 8) - 11);
}

function setFeedback(element, message, type = "") {
  element.textContent = message;
  element.className = "feedback-msg";
  if (type === "success") element.classList.add("is-success");
  if (type === "warning") element.classList.add("is-warning");
  if (type === "error") element.classList.add("is-error");
}

function togglePasswordVisibility(fieldId) {
  const el = document.getElementById(fieldId);
  if (el.type === "password") {
    el.type = "text";
  } else {
    el.type = "password";
  }
}

// System initialization and checks
function verifyCompatibility() {
  if (window.crypto && window.crypto.subtle && window.AudioContext) {
    els.browserInfo.textContent = "💻 System Status: Fully Compatible";
    els.browserInfo.style.backgroundColor = "var(--success-light)";
    els.browserInfo.style.color = "var(--success)";
  } else {
    els.browserInfo.textContent = "⚠️ Browser might miss Crypto/Audio APIs";
    els.browserInfo.style.backgroundColor = "var(--danger-light)";
    els.browserInfo.style.color = "var(--danger)";
  }
}

// Bind navigation click event
function initNavigation() {
  // Sidebar Tabs switching
  els.menuItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tabId = btn.getAttribute("data-tab");
      switchTab(tabId);
    });
  });
  
  // Mobile sidebar toggle
  els.mobileToggle.addEventListener("click", () => {
    els.sidebar.classList.toggle("is-open");
  });
}

function switchTab(tabId) {
  state.activeTab = tabId;
  
  // Update nav menu active states
  els.menuItems.forEach((btn) => {
    if (btn.getAttribute("data-tab") === tabId) {
      btn.classList.add("is-active");
    } else {
      btn.classList.remove("is-active");
    }
  });

  // Update visible panels
  els.tabViews.forEach((view) => {
    if (view.id === `view-${tabId}`) {
      view.classList.add("is-active");
    } else {
      view.classList.remove("is-active");
    }
  });
  
  // Update header text title
  const cleanTitle = tabId.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  els.pageTitle.textContent = cleanTitle === "Overview" ? "StegoLab Dashboard" : cleanTitle;
  
  // Close mobile navigation drawer
  els.sidebar.classList.remove("is-open");
}

// Custom Drag and Drop zone hookup
function setupDragZone(dropZone, inputEl, callback) {
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("is-dragging");
  });
  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("is-dragging");
  });
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("is-dragging");
    const files = e.dataTransfer.files;
    if (files.length) {
      inputEl.files = files;
      callback(files[0]);
    }
  });
  inputEl.addEventListener("change", () => {
    if (inputEl.files.length) {
      callback(inputEl.files[0]);
    }
  });
}

// Set preview and display container
function showFilePreview(container, imgElement, url) {
  imgElement.src = url;
  container.classList.add("has-file");
}

function clearFilePreview(container, imgElement) {
  imgElement.removeAttribute("src");
  container.classList.remove("has-file");
}

// Universal image loader
function loadImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please upload a valid image file."));
      return;
    }
    try {
      assertUploadLimit(file, "Image");
    } catch (err) {
      reject(err);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ img, url, width: img.naturalWidth, height: img.naturalHeight, name: file.name, file });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not parse image file."));
    };
    img.src = url;
  });
}

// ==========================================
// 4b. Core Image LSB Helpers
// ==========================================

// Draws an image onto an off-screen canvas and returns the canvas + 2D context
function drawImageToCanvas(imageElement) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = imageElement.naturalWidth;
  canvas.height = imageElement.naturalHeight;
  context.drawImage(imageElement, 0, 0);
  return { canvas, context };
}

// Writes a byte-array packet into image pixel LSBs (RGB channels only, skipping Alpha)
function writePacketToImageData(imageData, packet) {
  const data = imageData.data;
  const totalBits = packet.length * 8;
  let bitIndex = 0;

  for (let pixel = 0; pixel < data.length && bitIndex < totalBits; pixel += 4) {
    for (let channel = 0; channel < 3 && bitIndex < totalBits; channel++) {
      const byteVal = packet[Math.floor(bitIndex / 8)];
      const bit = (byteVal >> (7 - (bitIndex % 8))) & 1;
      data[pixel + channel] = (data[pixel + channel] & 254) | bit;
      bitIndex++;
    }
  }
}

// Reads a sequence of bytes from image pixel LSBs starting at startByte offset
function readBytesFromImageData(imageData, startByte, byteCount) {
  const data = imageData.data;
  const output = new Uint8Array(byteCount);

  for (let byteIndex = 0; byteIndex < byteCount; byteIndex++) {
    let value = 0;
    for (let bitInByte = 0; bitInByte < 8; bitInByte++) {
      const globalBit = (startByte + byteIndex) * 8 + bitInByte;
      // Each pixel has 4 channels (RGBA) but we only use RGB (3 channels)
      const pixelNumber = Math.floor(globalBit / 3);
      const channelNumber = globalBit % 3;
      const dataIndex = pixelNumber * 4 + channelNumber;
      if (dataIndex >= data.length) break;
      const bit = data[dataIndex] & 1;
      value = (value << 1) | bit;
    }
    output[byteIndex] = value;
  }

  return output;
}

// ==========================================
// 5. Tool 1: Image Text Steganography
// ===========================================

// Setup local tab buttons for HIDE/EXTRACT inside tool views
function setupSubTabs(encodeTab, decodeTab, encodePanel, decodePanel) {
  encodeTab.addEventListener("click", () => {
    encodeTab.classList.add("active");
    decodeTab.classList.remove("active");
    encodePanel.classList.add("active");
    decodePanel.classList.remove("active");
  });
  decodeTab.addEventListener("click", () => {
    decodeTab.classList.add("active");
    encodeTab.classList.remove("active");
    decodePanel.classList.add("active");
    encodePanel.classList.remove("active");
  });
}

function initImageTextTool() {
  setupSubTabs(
    document.getElementById("img-text-encode-tab"),
    document.getElementById("img-text-decode-tab"),
    document.getElementById("img-text-encode-panel"),
    document.getElementById("img-text-decode-panel")
  );

  setupDragZone(els.imgTextDrop, els.imgTextIn, handleImageTextCoverSelect);
  setupDragZone(els.imgTextExtractDrop, els.imgTextExtractIn, handleImageTextExtractSelect);

  els.imgTextEncrypt.addEventListener("change", () => {
    els.imgTextCryptoInputs.classList.toggle("hidden", !els.imgTextEncrypt.checked);
    updateImageTextStatus();
  });

  els.imgTextMessage.addEventListener("input", updateImageTextStatus);
  els.imgTextPassword.addEventListener("input", updateImageTextStatus);
  els.imgTextEncodeBtn.addEventListener("click", runImageTextEncoding);
  els.imgTextDecodeBtn.addEventListener("click", runImageTextDecoding);
}

function handleImageTextCoverSelect(file) {
  loadImage(file).then((loaded) => {
    state.imgTextCover = loaded;
    showFilePreview(els.imgTextPrevContainer, els.imgTextPrev, loaded.url);
    const capacity = getCapacityBytes(loaded.width, loaded.height);
    
    els.imgTextMeta.innerHTML = `
      <div><strong>Size:</strong> <span class="meta-val">${loaded.width}x${loaded.height}px</span></div>
      <div><strong>Max Capacity:</strong> <span class="meta-val">${bytesToFriendlySize(capacity)}</span></div>
    `;
    
    updateImageTextStatus();
  }).catch((err) => {
    state.imgTextCover = null;
    clearFilePreview(els.imgTextPrevContainer, els.imgTextPrev);
    els.imgTextMeta.innerHTML = `
      <div><strong>Size:</strong> <span class="meta-val">-</span></div>
      <div><strong>Max Capacity:</strong> <span class="meta-val">-</span></div>
    `;
    updateImageTextStatus();
    setFeedback(els.imgTextEncodeFeedback, err.message, "error");
  });
}

function updateImageTextStatus() {
  if (!state.imgTextCover) {
    setFeedback(els.imgTextEncodeFeedback, "Select an image to begin.", "");
    els.imgTextEncodeBtn.disabled = true;
    return;
  }

  const text = els.imgTextMessage.value;
  const rawBytes = encoder.encode(text).length;
  const isEncrypted = els.imgTextEncrypt.checked;
  const password = els.imgTextPassword.value;
  const capacity = getCapacityBytes(state.imgTextCover.width, state.imgTextCover.height);

  // Approximate encrypted wrapper size if password selected (16 salt + 12 IV + ciphertext + 11 header)
  const estimatedBytes = isEncrypted ? (28 + rawBytes) : rawBytes;
  els.imgTextMessageSize.textContent = bytesToFriendlySize(estimatedBytes);
  els.imgTextCapacityTotal.textContent = `Max capacity: ${bytesToFriendlySize(capacity)}`;

  const percent = Math.min(100, (estimatedBytes / capacity) * 100);
  els.imgTextProgress.style.width = `${percent}%`;
  
  if (estimatedBytes > capacity) {
    els.imgTextProgress.style.backgroundColor = "var(--danger)";
    setFeedback(els.imgTextEncodeFeedback, "Payload exceeds max carrier capacity.", "error");
    els.imgTextEncodeBtn.disabled = true;
    return;
  }
  
  els.imgTextProgress.style.backgroundColor = "var(--primary)";

  if (rawBytes === 0) {
    setFeedback(els.imgTextEncodeFeedback, "Enter a secret message to embed.", "");
    els.imgTextEncodeBtn.disabled = true;
    return;
  }

  if (isEncrypted && !password) {
    setFeedback(els.imgTextEncodeFeedback, "Password is required when encryption is enabled.", "error");
    els.imgTextEncodeBtn.disabled = true;
    return;
  }

  setFeedback(els.imgTextEncodeFeedback, "Ready to encode message.", "success");
  els.imgTextEncodeBtn.disabled = false;
}

async function runImageTextEncoding() {
  if (!state.imgTextCover) return;
  
  els.imgTextEncodeBtn.disabled = true;
  setFeedback(els.imgTextEncodeFeedback, "Deriving cryptographic keys and encoding pixels...", "");
  
  try {
    const textBytes = encoder.encode(els.imgTextMessage.value);
    const password = els.imgTextEncrypt.checked ? els.imgTextPassword.value : null;
    
    // Create V2 Packet (payloadType = 1: text)
    const packet = await createV2Packet(textBytes, 1, password);
    
    const { canvas, context } = drawImageToCanvas(state.imgTextCover.img);
    const imgData = context.getImageData(0, 0, canvas.width, canvas.height);
    
    // Inject packet
    writePacketToImageData(imgData, packet);
    context.putImageData(imgData, 0, 0);
    
    // Always force PNG download output to prevent compression loss
    canvas.toBlob((blob) => {
      if (state.imgTextEncodedUrl) {
        URL.revokeObjectURL(state.imgTextEncodedUrl);
      }
      state.imgTextEncodedUrl = URL.createObjectURL(blob);
      
      els.imgTextEncodedPrev.src = state.imgTextEncodedUrl;
      els.imgTextDownload.href = state.imgTextEncodedUrl;
      els.imgTextDownload.download = getPngDownloadName(state.imgTextCover.name);
      
      els.imgTextResultCard.classList.remove("hidden");
      setFeedback(els.imgTextEncodeFeedback, "Encoding successful! Click Download below.", "success");
      els.imgTextEncodeBtn.disabled = false;
    }, "image/png");
  } catch (err) {
    setFeedback(els.imgTextEncodeFeedback, err.message, "error");
    els.imgTextEncodeBtn.disabled = false;
  }
}

function handleImageTextExtractSelect(file) {
  loadImage(file).then((loaded) => {
    state.imgTextExtract = loaded;
    showFilePreview(els.imgTextExtractPrevContainer, els.imgTextExtractPrev, loaded.url);
    els.imgTextDecodeBtn.disabled = false;
    setFeedback(els.imgTextDecodeFeedback, "Ready to extract message.", "success");
  }).catch((err) => {
    state.imgTextExtract = null;
    clearFilePreview(els.imgTextExtractPrevContainer, els.imgTextExtractPrev);
    els.imgTextDecodeBtn.disabled = true;
    setFeedback(els.imgTextDecodeFeedback, err.message, "error");
  });
}

async function runImageTextDecoding() {
  if (!state.imgTextExtract) return;
  
  els.imgTextDecodeBtn.disabled = true;
  els.imgTextExtractedMessage.value = "";
  setFeedback(els.imgTextDecodeFeedback, "Reading pixel variables...", "");
  
  try {
    const { canvas, context } = drawImageToCanvas(state.imgTextExtract.img);
    const imgData = context.getImageData(0, 0, canvas.width, canvas.height);
    const password = els.imgTextExtractPassword.value;
    
    const packet = await extractPacketFromImage(imgData, password);
    
    if (packet.payloadType !== 1) {
      throw new Error("Carrier holds a file payload, not a text message. Use the File Hiding tool to extract.");
    }
    
    els.imgTextExtractedMessage.value = decoder.decode(packet.payloadBytes);
    setFeedback(els.imgTextDecodeFeedback, "Extraction completed successfully.", "success");
  } catch (err) {
    if (err.message === "PasswordRequired") {
      setFeedback(els.imgTextDecodeFeedback, "🔑 Password is required to decrypt this message.", "error");
    } else {
      setFeedback(els.imgTextDecodeFeedback, err.message, "error");
    }
  } finally {
    els.imgTextDecodeBtn.disabled = false;
  }
}

// Unified reader for dynamic images (V1/V2 parsing)
async function extractPacketFromImage(imageData, decryptPassword) {
  const first11Bytes = readBytesFromImageData(imageData, 0, 11);
  const hasMagic = MAGIC.every((byte, idx) => first11Bytes[idx] === byte);
  if (!hasMagic) {
    throw new Error("No StegoLab message found in this image.");
  }
  
  const version = first11Bytes[4];
  let totalPacketBytes;
  
  if (version === 2) {
    const payloadSize = (first11Bytes[7] << 24) | (first11Bytes[8] << 16) | (first11Bytes[9] << 8) | first11Bytes[10];
    const capacity = Math.max(0, Math.floor((imageData.width * imageData.height * 3) / 8));
    if (payloadSize < 0 || (payloadSize + 11) > capacity) {
      throw new Error("The hidden message appears to be damaged or incomplete.");
    }
    totalPacketBytes = readBytesFromImageData(imageData, 0, 11 + payloadSize);
  } else if (version === 1) {
    // V1 layout
    const payloadSize = (first11Bytes[5] << 24) | (first11Bytes[6] << 16) | (first11Bytes[7] << 8) | first11Bytes[8];
    const capacity = Math.max(0, Math.floor((imageData.width * imageData.height * 3) / 8));
    if (payloadSize < 0 || (payloadSize + 9) > capacity) {
      throw new Error("Legacy hidden message appears damaged.");
    }
    totalPacketBytes = readBytesFromImageData(imageData, 0, 9 + payloadSize);
  } else {
    throw new Error(`Unsupported packet version: ${version}`);
  }
  
  return await parsePacket(totalPacketBytes, decryptPassword);
}

// ==========================================
// 6. Tool 2: Image File Hiding
// ==========================================

function initImageFileTool() {
  setupSubTabs(
    document.getElementById("img-file-encode-tab"),
    document.getElementById("img-file-decode-tab"),
    document.getElementById("img-file-encode-panel"),
    document.getElementById("img-file-decode-panel")
  );

  setupDragZone(els.imgFileCoverDrop, els.imgFileCoverIn, handleImageFileCoverSelect);
  setupDragZone(els.imgFilePayloadDrop, els.imgFilePayloadIn, handleImageFilePayloadSelect);
  setupDragZone(els.imgFileExtractDrop, els.imgFileExtractIn, handleImageFileExtractSelect);

  els.imgFileEncrypt.addEventListener("change", () => {
    els.imgFileCryptoInputs.classList.toggle("hidden", !els.imgFileEncrypt.checked);
    updateImageFileStatus();
  });

  els.imgFilePassword.addEventListener("input", updateImageFileStatus);
  els.imgFileEncodeBtn.addEventListener("click", runImageFileEncoding);
  els.imgFileDecodeBtn.addEventListener("click", runImageFileDecoding);
  els.imgFileDownloadExtracted.addEventListener("click", downloadExtractedFile);
}

function handleImageFileCoverSelect(file) {
  loadImage(file).then((loaded) => {
    state.imgFileCover = loaded;
    showFilePreview(els.imgFileCoverPrevContainer, els.imgFileCoverPrev, loaded.url);
    const capacity = getCapacityBytes(loaded.width, loaded.height);
    
    els.imgFileMeta.innerHTML = `
      <div><strong>Size:</strong> <span class="meta-val">${loaded.width}x${loaded.height}px</span></div>
      <div><strong>Pixel Capacity:</strong> <span class="meta-val">${bytesToFriendlySize(capacity)}</span></div>
    `;
    updateImageFileStatus();
  }).catch((err) => {
    state.imgFileCover = null;
    clearFilePreview(els.imgFileCoverPrevContainer, els.imgFileCoverPrev);
    els.imgFileMeta.innerHTML = `
      <div><strong>Size:</strong> <span class="meta-val">-</span></div>
      <div><strong>Pixel Capacity:</strong> <span class="meta-val">-</span></div>
    `;
    updateImageFileStatus();
    setFeedback(els.imgFileEncodeFeedback, err.message, "error");
  });
}

function handleImageFilePayloadSelect(file) {
  try {
    assertUploadLimit(file, "Payload file");
  } catch (err) {
    state.imgFilePayload = null;
    els.imgFileSelectedName.textContent = `No file selected (Max ${bytesToFriendlySize(UPLOAD_LIMIT_BYTES)}).`;
    updateImageFileStatus();
    setFeedback(els.imgFileEncodeFeedback, err.message, "error");
    return;
  }
  
  // Read payload file
  const reader = new FileReader();
  reader.onload = (e) => {
    state.imgFilePayload = {
      name: file.name,
      type: file.type || "application/octet-stream",
      bytes: new Uint8Array(e.target.result)
    };
    els.imgFileSelectedName.textContent = `Attached: ${file.name} (${bytesToFriendlySize(file.size)})`;
    updateImageFileStatus();
  };
  reader.readAsArrayBuffer(file);
}

function updateImageFileStatus() {
  if (!state.imgFileCover || !state.imgFilePayload) {
    setFeedback(els.imgFileEncodeFeedback, "Select cover image and payload file to begin.", "");
    els.imgFileEncodeBtn.disabled = true;
    return;
  }

  const isEncrypted = els.imgFileEncrypt.checked;
  const password = els.imgFilePassword.value;
  const capacity = getCapacityBytes(state.imgFileCover.width, state.imgFileCover.height);

  // File payload serialized length (2 bytes filenameLen + nameBytes + 2 bytes mimeLen + mimeBytes + payloadBytes)
  const metaBytes = 4 + encoder.encode(state.imgFilePayload.name).length + encoder.encode(state.imgFilePayload.type).length;
  const payloadTotal = metaBytes + state.imgFilePayload.bytes.length;
  
  const estimatedBytes = isEncrypted ? (44 + payloadTotal) : payloadTotal;
  els.imgFilePayloadSize.textContent = `Estimated size: ${bytesToFriendlySize(estimatedBytes)}`;
  els.imgFileCapacityTotal.textContent = `Pixel LSB capacity: ${bytesToFriendlySize(capacity)}`;

  const percent = capacity > 0 ? Math.min(100, (estimatedBytes / capacity) * 100) : 100;
  els.imgFileProgress.style.width = `${percent}%`;

  if (isEncrypted && !password) {
    els.imgFileProgress.style.backgroundColor = "var(--primary)";
    setFeedback(els.imgFileEncodeFeedback, "Password is required when encryption is enabled.", "error");
    els.imgFileEncodeBtn.disabled = true;
    return;
  }

  if (estimatedBytes > capacity) {
    els.imgFileProgress.style.backgroundColor = "var(--warning)";
    setFeedback(
      els.imgFileEncodeFeedback,
      `File is under the ${bytesToFriendlySize(UPLOAD_LIMIT_BYTES)} upload limit, but larger than pixel capacity. It will use PNG container mode.`,
      "warning"
    );
    els.imgFileEncodeBtn.disabled = false;
    return;
  }

  els.imgFileProgress.style.backgroundColor = "var(--primary)";
  setFeedback(els.imgFileEncodeFeedback, "Ready to encode file payload.", "success");
  els.imgFileEncodeBtn.disabled = false;
}

async function runImageFileEncoding() {
  if (!state.imgFileCover || !state.imgFilePayload) return;
  els.imgFileEncodeBtn.disabled = true;
  setFeedback(els.imgFileEncodeFeedback, "Serializing file stream and modifying pixels...", "");

  try {
    const filePayloadBytes = serializeFilePayload(
      state.imgFilePayload.name,
      state.imgFilePayload.type,
      state.imgFilePayload.bytes
    );
    
    const password = els.imgFileEncrypt.checked ? els.imgFilePassword.value : null;
    
    // Create V2 Packet (payloadType = 2: file)
    const packet = await createV2Packet(filePayloadBytes, 2, password);
    
    const { canvas, context } = drawImageToCanvas(state.imgFileCover.img);
    const lsbCapacity = getCapacityBytes(canvas.width, canvas.height);
    const fitsPixelLsb = packet.length - 11 <= lsbCapacity;
    let outputBlob;
    let successMessage;

    if (fitsPixelLsb) {
      const imgData = context.getImageData(0, 0, canvas.width, canvas.height);
      writePacketToImageData(imgData, packet);
      context.putImageData(imgData, 0, 0);
      outputBlob = await canvasToBlob(canvas, "image/png");
      successMessage = "File embedded successfully using pixel LSB mode.";
    } else {
      const pngBlob = await canvasToBlob(canvas, "image/png");
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const outputBytes = appendPacketWithMarker(pngBytes, packet, IMAGE_FILE_MARKER);
      outputBlob = new Blob([outputBytes], { type: "image/png" });
      successMessage = "File embedded successfully using PNG container mode. Do not re-save, resize, or compress this PNG.";
    }

    if (state.imgFileEncodedUrl) URL.revokeObjectURL(state.imgFileEncodedUrl);
    state.imgFileEncodedUrl = URL.createObjectURL(outputBlob);
    els.imgFileEncodedPrev.src = state.imgFileEncodedUrl;
    els.imgFileDownload.href = state.imgFileEncodedUrl;
    els.imgFileDownload.download = getPngDownloadName(state.imgFileCover.name);
    els.imgFileResultCard.classList.remove("hidden");
    
    setFeedback(els.imgFileEncodeFeedback, successMessage, "success");
    els.imgFileEncodeBtn.disabled = false;

  } catch (err) {
    setFeedback(els.imgFileEncodeFeedback, err.message, "error");
    els.imgFileEncodeBtn.disabled = false;
  }
}

function handleImageFileExtractSelect(file) {
  loadImage(file).then((loaded) => {
    state.imgFileExtract = loaded;
    showFilePreview(els.imgFileExtractPrevContainer, els.imgFileExtractPrev, loaded.url);
    els.imgFileDecodeBtn.disabled = false;
    setFeedback(els.imgFileDecodeFeedback, "Ready to extract file.", "success");
  }).catch((err) => {
    state.imgFileExtract = null;
    clearFilePreview(els.imgFileExtractPrevContainer, els.imgFileExtractPrev);
    els.imgFileDecodeBtn.disabled = true;
    setFeedback(els.imgFileDecodeFeedback, err.message, "error");
  });
}

async function runImageFileDecoding() {
  if (!state.imgFileExtract) return;
  els.imgFileDecodeBtn.disabled = true;
  els.extractedFileBox.classList.add("hidden");
  setFeedback(els.imgFileDecodeFeedback, "Extracting file stream...", "");

  try {
    const password = els.imgFileExtractPassword.value;
    const appendedPacket = await readAppendedPacketFromFile(state.imgFileExtract.file, IMAGE_FILE_MARKER);
    let packet;

    if (appendedPacket) {
      packet = await parsePacket(appendedPacket, password);
    } else {
      const { canvas, context } = drawImageToCanvas(state.imgFileExtract.img);
      const imgData = context.getImageData(0, 0, canvas.width, canvas.height);
      packet = await extractPacketFromImage(imgData, password);
    }
    
    if (packet.payloadType !== 2) {
      throw new Error("Carrier holds a text message, not a file payload. Use the Image Text tool to extract.");
    }

    const parsedFile = deserializeFilePayload(packet.payloadBytes);
    state.extractedFile = parsedFile;

    els.extractedFileName.textContent = parsedFile.filename;
    els.extractedFileMeta.textContent = `${parsedFile.mimeType} - ${bytesToFriendlySize(parsedFile.fileBytes.length)}`;
    els.extractedFileBox.classList.remove("hidden");
    
    setFeedback(els.imgFileDecodeFeedback, "File extracted successfully! Click Download below.", "success");
  } catch (err) {
    if (err.message === "PasswordRequired") {
      setFeedback(els.imgFileDecodeFeedback, "🔑 Password is required to decrypt this file.", "error");
    } else {
      setFeedback(els.imgFileDecodeFeedback, err.message, "error");
    }
  } finally {
    els.imgFileDecodeBtn.disabled = false;
  }
}

function downloadExtractedFile() {
  if (!state.extractedFile) return;
  const blob = new Blob([state.extractedFile.fileBytes], { type: state.extractedFile.mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = state.extractedFile.filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// ==========================================
// 7. Tool 3: Audio WAV Steganography
// ==========================================

function initAudioTool() {
  setupSubTabs(
    document.getElementById("audio-encode-tab"),
    document.getElementById("audio-decode-tab"),
    document.getElementById("audio-encode-panel"),
    document.getElementById("audio-decode-panel")
  );

  setupDragZone(els.audioDrop, els.audioIn, handleAudioCoverSelect);
  setupDragZone(els.audioExtractDrop, els.audioExtractIn, handleAudioExtractSelect);

  els.audioEncrypt.addEventListener("change", () => {
    els.audioCryptoInputs.classList.toggle("hidden", !els.audioEncrypt.checked);
    updateAudioStatus();
  });

  els.audioMessage.addEventListener("input", updateAudioStatus);
  els.audioPassword.addEventListener("input", updateAudioStatus);
  els.audioEncodeBtn.addEventListener("click", runAudioEncoding);
  els.audioDecodeBtn.addEventListener("click", runAudioDecoding);
}

function findChunkOffset(view, chunkName) {
  const limit = view.byteLength - 8;
  const c0 = chunkName.charCodeAt(0);
  const c1 = chunkName.charCodeAt(1);
  const c2 = chunkName.charCodeAt(2);
  const c3 = chunkName.charCodeAt(3);
  for (let i = 12; i < limit; i++) {
    if (view.getUint8(i) === c0 &&
        view.getUint8(i+1) === c1 &&
        view.getUint8(i+2) === c2 &&
        view.getUint8(i+3) === c3) {
      return i;
    }
  }
  return -1;
}

function parseWavHeader(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  
  // Verify RIFF and WAVE
  const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
  
  if (riff !== "RIFF" || wave !== "WAVE") {
    throw new Error("Invalid audio format. Please upload a standard WAVE (.wav) file.");
  }
  
  const fmtOffset = findChunkOffset(view, "fmt ");
  if (fmtOffset === -1) {
    throw new Error("Corrupted WAV: missing format chunk.");
  }
  
  const format = view.getUint16(fmtOffset + 8, true);
  if (format !== 1) {
    throw new Error("Unsupported format. Only uncompressed integer PCM WAV is supported (No float/ADPCM/MP3/compressed WAV).");
  }
  
  const channels = view.getUint16(fmtOffset + 10, true);
  const rate = view.getUint32(fmtOffset + 12, true);
  const bits = view.getUint16(fmtOffset + 22, true);
  
  if (bits !== 8 && bits !== 16) {
    throw new Error(`Unsupported depth: ${bits}-bit. Only 8-bit or 16-bit PCM WAV is supported.`);
  }

  const dataOffset = findChunkOffset(view, "data");
  if (dataOffset === -1) {
    throw new Error("Corrupted WAV: missing sample data block.");
  }
  
  const dataSize = view.getUint32(dataOffset + 4, true);
  const samples = dataSize / (channels * (bits / 8));
  
  // Calculate capacity
  let capacityBytes = 0;
  if (bits === 8) {
    // 8-bit PCM can hide 1 bit per sample byte (minus header)
    capacityBytes = Math.floor(dataSize / 8) - 11;
  } else if (bits === 16) {
    // 16-bit PCM hides only in the low byte of 2-byte sample (1 bit per sample)
    capacityBytes = Math.floor((dataSize / 2) / 8) - 11;
  }
  capacityBytes = Math.max(0, capacityBytes);

  return {
    channels,
    rate,
    bits,
    dataOffset: dataOffset + 8,
    dataSize,
    samples,
    capacity: capacityBytes
  };
}

function handleAudioCoverSelect(file) {
  try {
    assertUploadLimit(file, "Audio file");
  } catch (err) {
    state.audioCover = null;
    els.audioInfoBox.classList.add("hidden");
    updateAudioStatus();
    setFeedback(els.audioEncodeFeedback, err.message, "error");
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const arrayBuffer = e.target.result;
      const parsed = parseWavHeader(arrayBuffer);
      
      state.audioCover = {
        name: file.name,
        buffer: new Uint8Array(arrayBuffer),
        info: parsed,
        url: URL.createObjectURL(file)
      };
      
      // Update UI specs card
      els.audioChannels.textContent = parsed.channels === 1 ? "1 (Mono)" : `${parsed.channels} (Stereo)`;
      els.audioRate.textContent = `${parsed.rate} Hz`;
      els.audioBits.textContent = `${parsed.bits}-bit PCM`;
      els.audioSamples.textContent = parsed.samples.toLocaleString();
      els.audioCapacity.textContent = bytesToFriendlySize(parsed.capacity);
      
      els.audioPlayerOriginal.src = state.audioCover.url;
      els.audioInfoBox.classList.remove("hidden");
      
      updateAudioStatus();
    } catch (err) {
      setFeedback(els.audioEncodeFeedback, err.message, "error");
    }
  };
  reader.readAsArrayBuffer(file);
}

function updateAudioStatus() {
  if (!state.audioCover) {
    setFeedback(els.audioEncodeFeedback, "Upload a WAV cover audio to begin.", "");
    els.audioEncodeBtn.disabled = true;
    return;
  }

  const text = els.audioMessage.value;
  const rawBytes = encoder.encode(text).length;
  const isEncrypted = els.audioEncrypt.checked;
  const password = els.audioPassword.value;
  const capacity = state.audioCover.info.capacity;

  const estimatedBytes = isEncrypted ? (28 + rawBytes) : rawBytes;
  els.audioMessageSize.textContent = bytesToFriendlySize(estimatedBytes);
  els.audioCapacityTotal.textContent = `Max capacity: ${bytesToFriendlySize(capacity)}`;

  const percent = Math.min(100, (estimatedBytes / capacity) * 100);
  els.audioProgress.style.width = `${percent}%`;

  if (estimatedBytes > capacity) {
    els.audioProgress.style.backgroundColor = "var(--danger)";
    setFeedback(els.audioEncodeFeedback, "Payload size exceeds WAV capacity limits.", "error");
    els.audioEncodeBtn.disabled = true;
    return;
  }
  
  els.audioProgress.style.backgroundColor = "var(--primary)";

  if (rawBytes === 0) {
    setFeedback(els.audioEncodeFeedback, "Enter a message to embed.", "");
    els.audioEncodeBtn.disabled = true;
    return;
  }

  if (isEncrypted && !password) {
    setFeedback(els.audioEncodeFeedback, "Password is required when encryption is enabled.", "error");
    els.audioEncodeBtn.disabled = true;
    return;
  }

  setFeedback(els.audioEncodeFeedback, "Ready to encode audio.", "success");
  els.audioEncodeBtn.disabled = false;
}

async function runAudioEncoding() {
  if (!state.audioCover) return;
  els.audioEncodeBtn.disabled = true;
  setFeedback(els.audioEncodeFeedback, "Deriving key and encoding WAV samples...", "");

  try {
    const textBytes = encoder.encode(els.audioMessage.value);
    const password = els.audioEncrypt.checked ? els.audioPassword.value : null;
    const packet = await createV2Packet(textBytes, 1, password);

    // Make copy of WAV binary
    const outputBuffer = new Uint8Array(state.audioCover.buffer);
    const info = state.audioCover.info;

    // Inject packet using WAV rules
    writePacketToAudio(outputBuffer, info.dataOffset, info.bits, packet);

    const blob = new Blob([outputBuffer], { type: "audio/wav" });
    if (state.audioEncodedUrl) URL.revokeObjectURL(state.audioEncodedUrl);
    state.audioEncodedUrl = URL.createObjectURL(blob);

    els.audioPlayerEncoded.src = state.audioEncodedUrl;
    els.audioDownload.href = state.audioEncodedUrl;
    els.audioResultCard.classList.remove("hidden");
    
    setFeedback(els.audioEncodeFeedback, "Audio encoding completed successfully!", "success");
    els.audioEncodeBtn.disabled = false;
  } catch (err) {
    setFeedback(els.audioEncodeFeedback, err.message, "error");
    els.audioEncodeBtn.disabled = false;
  }
}

function writePacketToAudio(data, startIndex, bitsPerSample, packet) {
  const totalBits = packet.length * 8;
  let bitIndex = 0;
  
  if (bitsPerSample === 8) {
    for (let i = startIndex; i < data.length && bitIndex < totalBits; i++) {
      const byte = packet[Math.floor(bitIndex / 8)];
      const bit = (byte >> (7 - (bitIndex % 8))) & 1;
      data[i] = (data[i] & 254) | bit;
      bitIndex++;
    }
  } else if (bitsPerSample === 16) {
    // 16-bit PCM: write only in the low byte (even offsets relative to startIndex)
    for (let i = startIndex; i < data.length && bitIndex < totalBits; i += 2) {
      const byte = packet[Math.floor(bitIndex / 8)];
      const bit = (byte >> (7 - (bitIndex % 8))) & 1;
      data[i] = (data[i] & 254) | bit; // low byte
      bitIndex++;
    }
  }
}

function handleAudioExtractSelect(file) {
  try {
    assertUploadLimit(file, "Encoded audio file");
  } catch (err) {
    state.audioExtract = null;
    els.audioDecodeBtn.disabled = true;
    setFeedback(els.audioExtractFeedback, err.message, "error");
    return;
  }
  
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const arrayBuffer = e.target.result;
      const parsed = parseWavHeader(arrayBuffer);
      
      state.audioExtract = {
        buffer: new Uint8Array(arrayBuffer),
        info: parsed
      };
      
      els.audioDecodeBtn.disabled = false;
      setFeedback(els.audioExtractFeedback, "WAV audio loaded. Ready to extract.", "success");
    } catch (err) {
      setFeedback(els.audioExtractFeedback, err.message, "error");
    }
  };
  reader.readAsArrayBuffer(file);
}

async function runAudioDecoding() {
  if (!state.audioExtract) return;
  els.audioDecodeBtn.disabled = true;
  els.audioExtractedMessage.value = "";
  setFeedback(els.audioExtractFeedback, "Scanning WAV sample bytes...", "");

  try {
    const info = state.audioExtract.info;
    const password = els.audioExtractPassword.value;
    
    const packet = await readPacketFromAudio(state.audioExtract.buffer, info.dataOffset, info.bits, password);
    
    if (packet.payloadType !== 1) {
      throw new Error("Invalid payload type inside audio carrier.");
    }
    
    els.audioExtractedMessage.value = decoder.decode(packet.payloadBytes);
    setFeedback(els.audioExtractFeedback, "Message extracted successfully.", "success");
  } catch (err) {
    if (err.message === "PasswordRequired") {
      setFeedback(els.audioExtractFeedback, "🔑 Password is required to decrypt this message.", "error");
    } else {
      setFeedback(els.audioExtractFeedback, err.message, "error");
    }
  } finally {
    els.audioDecodeBtn.disabled = false;
  }
}

async function readPacketFromAudio(data, startIndex, bitsPerSample, decryptPassword) {
  const headerBytes = new Uint8Array(11);
  const step = bitsPerSample === 16 ? 2 : 1;
  
  // Read first 11 bytes (88 bits)
  for (let b = 0; b < 11; b++) {
    let value = 0;
    for (let bit = 0; bit < 8; bit++) {
      const idx = startIndex + (b * 8 + bit) * step;
      if (idx >= data.length) throw new Error("Audio file ended unexpectedly.");
      const lsb = data[idx] & 1;
      value = (value << 1) | lsb;
    }
    headerBytes[b] = value;
  }
  
  const hasMagic = MAGIC.every((byte, idx) => headerBytes[idx] === byte);
  if (!hasMagic) {
    throw new Error("No StegoLab header found in this audio file.");
  }
  
  const version = headerBytes[4];
  let totalSize = 11;
  
  if (version === 2) {
    const payloadSize = (headerBytes[7] << 24) | (headerBytes[8] << 16) | (headerBytes[9] << 8) | headerBytes[10];
    totalSize += payloadSize;
  } else if (version === 1) {
    const payloadSize = (headerBytes[5] << 24) | (headerBytes[6] << 16) | (headerBytes[7] << 8) | headerBytes[8];
    totalSize = 9 + payloadSize;
  } else {
    throw new Error(`Unsupported packet version: ${version}`);
  }
  
  // Read full packet
  const packetBytes = new Uint8Array(totalSize);
  for (let b = 0; b < totalSize; b++) {
    let value = 0;
    for (let bit = 0; bit < 8; bit++) {
      const idx = startIndex + (b * 8 + bit) * step;
      if (idx >= data.length) throw new Error("Audio buffer overflow while reading.");
      const lsb = data[idx] & 1;
      value = (value << 1) | lsb;
    }
    packetBytes[b] = value;
  }
  
  return await parsePacket(packetBytes, decryptPassword);
}

// ==========================================
// 8. Tool 4: Video Steganography (Container-Append Method)
// ==========================================

// STGV = StegoLab Video marker: [S=83, T=84, G=71, V=86]
const STGV_MARKER = new Uint8Array([83, 84, 71, 86]);

function initVideoTool() {
  // Sub-tabs inside the video section
  setupSubTabs(
    document.getElementById("video-encode-tab"),
    document.getElementById("video-decode-tab"),
    document.getElementById("video-encode-panel"),
    document.getElementById("video-decode-panel")
  );

  // Third tab (Compression Demo) hookup manually
  const demoTab = document.getElementById("video-demo-tab");
  const encodeTab = document.getElementById("video-encode-tab");
  const decodeTab = document.getElementById("video-decode-tab");
  const demoPanel = document.getElementById("video-demo-panel");
  const encodePanel = document.getElementById("video-encode-panel");
  const decodePanel = document.getElementById("video-decode-panel");

  demoTab.addEventListener("click", () => {
    [encodeTab, decodeTab, demoTab].forEach(t => t.classList.remove("active"));
    [encodePanel, decodePanel, demoPanel].forEach(p => p.classList.remove("active"));
    demoTab.classList.add("active");
    demoPanel.classList.add("active");
    // Sync demo player with uploaded video
    if (state.videoFile) {
      const demoPlayer = document.getElementById("video-demo-player");
      if (!demoPlayer.src) {
        demoPlayer.src = URL.createObjectURL(state.videoFile);
      }
      document.getElementById("video-btn-simulate").disabled = false;
    }
  });

  // Drag-drop for video upload
  const videoDropZone = document.getElementById("video-drop-zone");
  const videoInput = document.getElementById("video-input");
  setupDragZone(videoDropZone, videoInput, handleVideoSelect);

  // Extract drop
  const videoExtractDrop = document.getElementById("video-extract-drop");
  const videoExtractInput = document.getElementById("video-extract-input");
  setupDragZone(videoExtractDrop, videoExtractInput, handleVideoExtractSelect);

  // Encryption toggle
  const videoEncryptToggle = document.getElementById("video-encrypt-toggle");
  const videoCryptoInputs = document.getElementById("video-crypto-inputs");
  videoEncryptToggle.addEventListener("change", () => {
    videoCryptoInputs.classList.toggle("hidden", !videoEncryptToggle.checked);
    updateVideoEncodeStatus();
  });

  // Message typing updates status
  document.getElementById("video-encode-message").addEventListener("input", updateVideoEncodeStatus);
  document.getElementById("video-encode-password").addEventListener("input", updateVideoEncodeStatus);

  // Buttons
  document.getElementById("video-encode-btn").addEventListener("click", runVideoEncoding);
  document.getElementById("video-decode-btn").addEventListener("click", runVideoDecoding);

  // Compression demo button
  document.getElementById("video-btn-simulate").addEventListener("click", runVideoSimulation);
  document.getElementById("video-compression-slider").addEventListener("input", runVideoCompressionSimulation);
}

function handleVideoSelect(file) {
  const feedback = document.getElementById("video-encode-feedback");

  try {
    assertUploadLimit(file, "Video file");
  } catch (err) {
    state.videoFile = null;
    document.getElementById("video-encode-result").classList.add("hidden");
    updateVideoEncodeStatus();
    setFeedback(feedback, err.message, "error");
    return;
  }

  state.videoFile = file;
  const url = URL.createObjectURL(file);

  // Show video preview in hide panel
  const wrapper = document.getElementById("video-preview-wrapper");
  const preview = document.getElementById("video-preview");
  preview.src = url;
  wrapper.classList.remove("hidden");

  // Show metadata
  const metaRow = document.getElementById("video-file-meta");
  document.getElementById("video-file-name").textContent = file.name;
  document.getElementById("video-file-size").textContent = bytesToFriendlySize(file.size);
  metaRow.classList.remove("hidden");

  // Reset result card
  document.getElementById("video-encode-result").classList.add("hidden");

  updateVideoEncodeStatus();
}

function updateVideoEncodeStatus() {
  const encodeBtn = document.getElementById("video-encode-btn");
  const feedback = document.getElementById("video-encode-feedback");
  const message = document.getElementById("video-encode-message").value;
  const isEncrypted = document.getElementById("video-encrypt-toggle").checked;
  const password = document.getElementById("video-encode-password").value;

  const rawBytes = encoder.encode(message).length;
  document.getElementById("video-message-size").textContent = bytesToFriendlySize(rawBytes);

  if (!state.videoFile) {
    setFeedback(feedback, "Upload a video file to begin.", "");
    encodeBtn.disabled = true;
    return;
  }
  if (rawBytes === 0) {
    setFeedback(feedback, "Enter a secret message to embed.", "");
    encodeBtn.disabled = true;
    return;
  }
  if (isEncrypted && !password) {
    setFeedback(feedback, "Password is required when encryption is enabled.", "error");
    encodeBtn.disabled = true;
    return;
  }

  setFeedback(feedback, "Ready to encode message into the video container.", "success");
  encodeBtn.disabled = false;
}

async function runVideoEncoding() {
  const feedback = document.getElementById("video-encode-feedback");
  const encodeBtn = document.getElementById("video-encode-btn");
  encodeBtn.disabled = true;
  setFeedback(feedback, "Reading video file and encoding message...", "");

  try {
    const message = document.getElementById("video-encode-message").value;
    const isEncrypted = document.getElementById("video-encrypt-toggle").checked;
    const password = isEncrypted ? document.getElementById("video-encode-password").value : null;

    // Build V2 packet
    const textBytes = encoder.encode(message);
    const packet = await createV2Packet(textBytes, 1, password);

    // Read the original video file
    const originalBuffer = await state.videoFile.arrayBuffer();
    const originalBytes = new Uint8Array(originalBuffer);

    // Footer structure appended AFTER the video:
    // [packet bytes] + [STGV marker 4 bytes] + [packet length 4 bytes big-endian]
    const footer = new Uint8Array(4);
    footer[0] = (packet.length >>> 24) & 255;
    footer[1] = (packet.length >>> 16) & 255;
    footer[2] = (packet.length >>> 8) & 255;
    footer[3] = packet.length & 255;

    // Assemble: original + packet + STGV + 4-byte length
    const totalLen = originalBytes.length + packet.length + STGV_MARKER.length + footer.length;
    const outputBuffer = new Uint8Array(totalLen);
    outputBuffer.set(originalBytes, 0);
    outputBuffer.set(packet, originalBytes.length);
    outputBuffer.set(STGV_MARKER, originalBytes.length + packet.length);
    outputBuffer.set(footer, originalBytes.length + packet.length + STGV_MARKER.length);

    // Create blob and update UI
    const mimeType = state.videoFile.type || "video/mp4";
    const blob = new Blob([outputBuffer], { type: mimeType });
    const encodedUrl = URL.createObjectURL(blob);

    // Set the download filename to match original extension
    const ext = state.videoFile.name.split(".").pop() || "mp4";
    const downloadLink = document.getElementById("video-encode-download");
    downloadLink.href = encodedUrl;
    downloadLink.download = `stegolab-encoded.${ext}`;

    // Show playback of encoded video (looks identical)
    const encodedPlayer = document.getElementById("video-encoded-player");
    encodedPlayer.src = encodedUrl;

    document.getElementById("video-encode-result").classList.remove("hidden");
    setFeedback(feedback, `Success! Message encoded. Video size increased by ${bytesToFriendlySize(packet.length + 8)}.`, "success");
    encodeBtn.disabled = false;
  } catch (err) {
    setFeedback(feedback, err.message, "error");
    encodeBtn.disabled = false;
  }
}

function handleVideoExtractSelect(file) {
  const decodeBtn = document.getElementById("video-decode-btn");
  const feedback = document.getElementById("video-decode-feedback");

  try {
    assertUploadLimit(file, "Encoded video file");
  } catch (err) {
    state.videoExtractFile = null;
    decodeBtn.disabled = true;
    setFeedback(feedback, err.message, "error");
    return;
  }

  state.videoExtractFile = file;
  setFeedback(feedback, `Loaded: ${file.name} (${bytesToFriendlySize(file.size)}). Ready to extract.`, "success");
  decodeBtn.disabled = false;
}

async function runVideoDecoding() {
  const feedback = document.getElementById("video-decode-feedback");
  const decodeBtn = document.getElementById("video-decode-btn");
  const extractedMsg = document.getElementById("video-extracted-message");

  decodeBtn.disabled = true;
  extractedMsg.value = "";
  setFeedback(feedback, "Scanning video container for hidden data...", "");

  try {
    if (!state.videoExtractFile) throw new Error("No video file selected.");

    const password = document.getElementById("video-extract-password").value;
    const fileBuffer = await state.videoExtractFile.arrayBuffer();
    const data = new Uint8Array(fileBuffer);

    // Read last 8 bytes: [STGV 4 bytes] + [packet length 4 bytes]
    if (data.length < 8) throw new Error("File is too small to contain a StegoLab payload.");

    const tailOffset = data.length - 8;
    const marker = String.fromCharCode(data[tailOffset], data[tailOffset+1], data[tailOffset+2], data[tailOffset+3]);

    if (marker !== "STGV") {
      throw new Error("No StegoLab data found in this video. Make sure you are using a file encoded by StegoLab and that it has not been re-encoded or converted.");
    }

    const packetLength =
      (data[tailOffset + 4] << 24) |
      (data[tailOffset + 5] << 16) |
      (data[tailOffset + 6] << 8) |
       data[tailOffset + 7];

    if (packetLength <= 0 || packetLength > data.length - 8) {
      throw new Error("StegoLab packet data appears corrupted or truncated.");
    }

    const packetStart = tailOffset - packetLength;
    const packetBytes = data.subarray(packetStart, packetStart + packetLength);

    const result = await parsePacket(packetBytes, password);

    if (result.payloadType !== 1) {
      throw new Error("Video payload is not a text message.");
    }

    extractedMsg.value = decoder.decode(result.payloadBytes);
    setFeedback(feedback, "Message extracted successfully.", "success");
  } catch (err) {
    if (err.message === "PasswordRequired") {
      setFeedback(feedback, "🔑 Password is required to decrypt this message.", "error");
    } else {
      setFeedback(feedback, err.message, "error");
    }
  } finally {
    decodeBtn.disabled = false;
  }
}

// ==========================================
// 8b. Video Compression Demo (Educational)
// ==========================================

function runVideoSimulation() {
  // Use the video-demo-player for the compression demo
  const video = document.getElementById("video-demo-player");
  if (!state.videoFile) {
    alert("Please upload a video first from the Hide Message tab.");
    return;
  }
  if (!video.src) {
    video.src = URL.createObjectURL(state.videoFile);
    video.addEventListener("loadedmetadata", performVideoSlice, { once: true });
    return;
  }
  if (!video.videoWidth) {
    video.addEventListener("loadedmetadata", performVideoSlice, { once: true });
    return;
  }
  performVideoSlice();
}

function performVideoSlice() {
  const video = document.getElementById("video-demo-player");
  const w = video.videoWidth;
  const h = video.videoHeight;

  if (!w || !h) return;

  const canvasOrig = document.getElementById("video-canvas-original");
  const canvasStego = document.getElementById("video-canvas-stego");

  document.getElementById("video-frame-num").textContent = `Time stamp: ${video.currentTime.toFixed(2)}s`;
  document.getElementById("video-frame-res").textContent = `${w} x ${h}px`;

  canvasOrig.width = w;
  canvasOrig.height = h;
  canvasStego.width = w;
  canvasStego.height = h;

  const ctxOrig = canvasOrig.getContext("2d");
  const ctxStego = canvasStego.getContext("2d");

  ctxOrig.drawImage(video, 0, 0, w, h);
  ctxStego.drawImage(video, 0, 0, w, h);

  // Inject mock LSB test pattern to calculate bit error rates later
  const stegoImgData = ctxStego.getImageData(0, 0, w, h);
  const data = stegoImgData.data;

  const testMessage = "STEGO-VIDEO-LSB-SECRET-MESSAGE-TEST-PATTERN-12345-STEGO-VIDEO-LSB-SECRET-MESSAGE-TEST-PATTERN-12345";
  const testBytes = encoder.encode(testMessage);
  const testBits = [];
  for (let i = 0; i < testBytes.length; i++) {
    for (let b = 0; b < 8; b++) {
      testBits.push((testBytes[i] >> (7 - b)) & 1);
    }
  }

  state.videoTestBits = testBits;

  let bitIndex = 0;
  for (let p = 0; p < data.length && bitIndex < testBits.length; p += 4) {
    for (let c = 0; c < 3 && bitIndex < testBits.length; c++) {
      data[p + c] = (data[p + c] & 254) | testBits[bitIndex];
      bitIndex++;
    }
  }
  ctxStego.putImageData(stegoImgData, 0, 0);

  document.getElementById("video-sim-output").classList.remove("hidden");
  runVideoCompressionSimulation();
}

function runVideoCompressionSimulation() {
  if (!state.videoTestBits) return;

  const slider = document.getElementById("video-compression-slider");
  const quality = parseFloat(slider.value) / 100;
  document.getElementById("video-slider-val").textContent = `${Math.round(quality * 100)}%`;

  const canvasStego = document.getElementById("video-canvas-stego");
  const canvasComp = document.getElementById("video-canvas-compressed");
  const ctxComp = canvasComp.getContext("2d");

  canvasComp.width = canvasStego.width;
  canvasComp.height = canvasStego.height;

  const jpegUrl = canvasStego.toDataURL("image/jpeg", quality);
  const tempImg = new Image();
  tempImg.onload = () => {
    ctxComp.drawImage(tempImg, 0, 0);

    const compImgData = ctxComp.getImageData(0, 0, canvasComp.width, canvasComp.height);
    const compData = compImgData.data;

    let bitIndex = 0;
    let errors = 0;
    const testBits = state.videoTestBits;

    for (let p = 0; p < compData.length && bitIndex < testBits.length; p += 4) {
      for (let c = 0; c < 3 && bitIndex < testBits.length; c++) {
        const expected = testBits[bitIndex];
        const extracted = compData[p + c] & 1;
        if (extracted !== expected) errors++;
        bitIndex++;
      }
    }

    const ber = (errors / testBits.length) * 100;
    const statusEl = document.getElementById("video-readability-status");
    const detailEl = document.getElementById("video-comp-details");

    if (ber === 0) {
      statusEl.textContent = "Success (0% bit errors)";
      statusEl.className = "readability-badge is-success";
      detailEl.textContent = "LSB bits are preserved at near-lossless quality. In real video encoding with motion vectors, even this would be corrupted.";
    } else {
      statusEl.textContent = `Corrupted (${ber.toFixed(1)}% bit errors)`;
      statusEl.className = "readability-badge is-danger";
      detailEl.textContent = `Lossy block-artifacts have flipped ${errors} bits. The hidden message is unreadable — this is why StegoLab uses container-append instead of pixel LSB for video.`;
    }
  };
  tempImg.src = jpegUrl;
}


// ==========================================
// 9. Interactive Hero Canvas Animation
// ==========================================

function drawHeroFrame(context, width, height, tick) {
  const rightStart = width * 0.55;
  const centerY = height * 0.5;
  const imageWidth = Math.min(width * 0.32, 450);
  const imageHeight = imageWidth * 0.65;
  const imageX = rightStart;
  const imageY = centerY - imageHeight * 0.45;

  // Outer frame
  context.strokeStyle = "rgba(37, 99, 235, 0.4)";
  context.lineWidth = 2;
  context.strokeRect(imageX, imageY, imageWidth, imageHeight);

  // Scan line animation
  context.fillStyle = "rgba(13, 148, 136, 0.7)";
  for (let i = 0; i < 30; i += 1) {
    const progress = ((tick * 0.003 + i * 0.08) % 1);
    const x = imageX - 80 + progress * (imageWidth + 120);
    const y = imageY + 16 + ((i * 29) % Math.max(1, imageHeight - 32));
    context.fillRect(x, y, 12, 1.5);
  }

  // Draw grid nodes
  for (let y = 0; y < 10; y += 1) {
    for (let x = 0; x < 15; x += 1) {
      const noise = Math.sin((x * 17 + y * 13 + tick * 0.03) * 0.5);
      const alpha = 0.1 + Math.max(0, noise) * 0.35;
      context.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      context.fillRect(
        imageX + 16 + x * ((imageWidth - 32) / 15),
        imageY + 16 + y * ((imageHeight - 32) / 10),
        5,
        5
      );
    }
  }

  context.fillStyle = "rgba(255, 255, 255, 0.5)";
  context.font = "700 11px ui-monospace, 'JetBrains Mono', monospace";
  context.fillText("ENCODING...", imageX + 16, imageY - 10);
  context.fillText("LSB ACTIVE", imageX + imageWidth - 82, imageY + imageHeight + 18);
}

function startHeroCanvas() {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  let animationId;

  function render(tick = 0) {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(rect.width * ratio));
    const height = Math.max(1, Math.floor(rect.height * ratio));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#0f172a";
    context.fillRect(0, 0, width, height);

    context.save();
    context.scale(ratio, ratio);
    drawHeroFrame(context, rect.width, rect.height, tick);
    context.restore();

    animationId = requestAnimationFrame(render);
  }

  render();
  window.addEventListener("beforeunload", () => cancelAnimationFrame(animationId));
}

// ==========================================
// 10. Initialization
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  verifyCompatibility();
  initNavigation();
  initImageTextTool();
  initImageFileTool();
  initAudioTool();
  initVideoTool();
  startHeroCanvas();
});

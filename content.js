// Wrap everything in IIFE for isolation
(function () {
  "use strict";

  // Load content from Chrome storage
  let pagecontent = {
    cover_letter_frontend: {
      title: "Cover Letter - Frontend",
      description:
        "I am very suitable for this job because.... well I am the best",
    },
    cover_letter_backend: {
      title: "Cover Letter - Backend",
      description: "Expert in Node.js, Python, and database management",
    },
    resume_summary: {
      title: "Resume Summary",
      description: "5+ years of experience in full-stack development",
    },
  };

  let editingKey = null;
  let isAddingNew = false;
  let pendingTitle = "";
  let shadowRoot = null;

  function loadContent() {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.get(["pagecontent"], (result) => {
        if (chrome.runtime.lastError) {
          console.log("Storage not available, using defaults");
          return;
        }
        if (result.pagecontent && Object.keys(result.pagecontent).length > 0) {
          pagecontent = result.pagecontent;
          console.log("Loaded content from storage");
        }
      });
    }
  }

  function saveContent() {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.set({ pagecontent }, () => {
        if (chrome.runtime.lastError) {
          console.log("Could not save to storage");
        } else {
          console.log("Content saved");
        }
      });
    }
  }

  loadContent();

  function checkModalClass() {
    showPopup();
  }

  function getZoomLevel() {
    return window.devicePixelRatio || 1;
  }

  function getInverseWidth(baseWidth = 400) {
    const zoomLevel = getZoomLevel();
    return baseWidth / zoomLevel;
  }

  function isDarkMode() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  }

  function getThemeColors() {
    const dark = isDarkMode();
    return {
      background: dark ? "#1e1e1e" : "#ffffff",
      text: dark ? "#e0e0e0" : "#000000",
      border: dark ? "#404040" : "#e0e0e0",
      cardBg: dark ? "#2d2d2d" : "#f5f5f5",
      cardBorder: dark ? "#404040" : "#d0d0d0",
      buttonBg: dark ? "#404040" : "#e0e0e0",
      buttonText: dark ? "#ffffff" : "#000000",
    };
  }

  function showPopup() {
    // Check if shadow container already exists
    let container = document.getElementById("my-extension-shadow-host");

    if (container && shadowRoot) {
      updatePopupContent();
      updatePopupWidth();
      return;
    }

    // Create shadow DOM container
    container = document.createElement("div");
    container.id = "my-extension-shadow-host";
    container.style.cssText =
      "all: initial; position: fixed; top: 0; left: 0; z-index: 2147483647;";

    // Create Shadow DOM
    shadowRoot = container.attachShadow({ mode: "open" });

    const width = getInverseWidth();
    const colors = getThemeColors();

    // Add all styles and content inside shadow DOM
    shadowRoot.innerHTML = `
      <style>
        :host {
          all: initial;
        }
        
        * {
          box-sizing: border-box;
        }
        
        #ext-popup-content {
          all: initial;
          display: block;
          position: fixed;
          top: 20px;
          right: 20px;
          width: ${width}px;
          max-width: 90vw;
          max-height: 90vh;
          background: ${colors.background};
          color: ${colors.text};
          border-radius: 8px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.3);
          padding: 16px;
          font-family: Arial, sans-serif;
          transition: width 0.2s ease;
          overflow-y: auto;
          z-index: 2147483647;
        }
        
        .ext-tip {
          margin-bottom: 10px;
          padding: 8px;
          background: rgba(0,123,255,0.1);
          border-radius: 4px;
          font-size: 13px;
        }
        
        .ext-btn-container {
          display: flex;
          gap: 8px;
          margin-bottom: 10px;
        }
        
        .ext-btn {
          padding: 6px 12px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
          font-family: Arial, sans-serif;
        }
        
        .ext-btn-close {
          background: ${colors.buttonBg};
          color: ${colors.buttonText};
        }
        
        .ext-btn-add {
          background: #28a745;
          color: white;
        }
        
        .ext-draggable-item {
          margin: 10px 0;
          padding: 12px;
          background: ${colors.cardBg};
          border: 1px solid ${colors.cardBorder};
          border-radius: 6px;
          cursor: grab;
          transition: transform 0.2s;
        }
        
        .ext-draggable-item:active {
          cursor: grabbing;
        }
        
        .ext-item-title {
          font-weight: bold;
          margin-bottom: 6px;
          color: ${colors.text};
          font-family: Arial, sans-serif;
        }
        
        .ext-item-desc {
          font-size: 14px;
          color: ${colors.text};
          opacity: 0.8;
          margin-bottom: 8px;
          font-family: Arial, sans-serif;
        }
        
        .ext-item-buttons {
          display: flex;
          gap: 5px;
        }
        
        .ext-btn-copy, .ext-btn-edit, .ext-btn-delete {
          padding: 4px 8px;
          font-size: 12px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-family: Arial, sans-serif;
        }
        
        .ext-btn-copy {
          background: #6c757d;
          color: white;
        }
        
        .ext-btn-edit {
          background: #ffc107;
          color: #000;
        }
        
        .ext-btn-delete {
          background: #dc3545;
          color: white;
        }
        
        .ext-form {
          margin: 10px 0;
          padding: 15px;
          border: 2px dashed ${colors.border};
          background: ${colors.cardBg};
          border-radius: 6px;
        }
        
        .ext-form-header {
          font-weight: bold;
          margin-bottom: 10px;
          color: ${colors.text};
          font-family: Arial, sans-serif;
        }
        
        .ext-editable {
          display: block;
          width: 100%;
          padding: 8px;
          margin-bottom: 8px;
          border: 1px solid #ccc;
          border-radius: 4px;
          font-size: 13px;
          background: ${colors.background};
          color: ${colors.text};
          font-family: Arial, sans-serif;
          line-height: 1.4;
          box-sizing: border-box;
          cursor: text;
          min-height: 32px;
          word-wrap: break-word;
          overflow-wrap: break-word;
        }
        
        .ext-editable:focus {
          outline: 2px solid #007bff;
          outline-offset: 1px;
          border-color: #007bff;
        }
        
        .ext-editable[data-placeholder]:empty:before {
          content: attr(data-placeholder);
          color: #999;
        }
        
        .ext-editable-large {
          min-height: 80px;
          max-height: 200px;
          overflow-y: auto;
        }
        
        .ext-form-buttons {
          display: flex;
          gap: 5px;
        }
        
        .ext-btn-save {
          padding: 6px 12px;
          font-size: 12px;
          background: #28a745;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-family: Arial, sans-serif;
        }
        
        .ext-btn-cancel {
          padding: 6px 12px;
          font-size: 12px;
          background: #6c757d;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-family: Arial, sans-serif;
        }
        
        .ext-label {
          display: block;
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 4px;
          color: ${colors.text};
          font-family: Arial, sans-serif;
        }
        
        .ext-field-group {
          margin-bottom: 12px;
        }
      </style>
      
      <div id="ext-popup-content">
        <div class="ext-tip">
          💡 <strong>Tip:</strong> Drag items to textareas, edit inline, add new items, or drag external text here
        </div>
        
        <div class="ext-btn-container">
          <button class="ext-btn ext-btn-close" id="ext-close-btn">Close</button>
          <button class="ext-btn ext-btn-add" id="ext-add-btn">+ Add New</button>
        </div>
        
        <div id="ext-add-new-container"></div>
        <div id="ext-draggable-items"></div>
      </div>
    `;

    document.body.appendChild(container);

    // Setup event listeners inside shadow DOM
    setupShadowEventListeners();
    setupPopupDropZone();
    updatePopupContent();
  }

  function setupShadowEventListeners() {
    const closeBtn = shadowRoot.getElementById("ext-close-btn");
    const addBtn = shadowRoot.getElementById("ext-add-btn");

    if (closeBtn) {
      closeBtn.onclick = (e) => {
        e.stopPropagation();
        removePopup();
      };
    }

    if (addBtn) {
      addBtn.onclick = (e) => {
        e.stopPropagation();
        toggleAddNew();
      };
    }
  }

  function setupPopupDropZone() {
    const popupContent = shadowRoot.getElementById("ext-popup-content");
    if (!popupContent) return;

    let isDraggingExternal = false;

    popupContent.addEventListener("dragenter", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    popupContent.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";

      const draggedItem = shadowRoot.querySelector(
        '.ext-draggable-item[style*="opacity: 0.5"]'
      );
      if (!draggedItem) {
        isDraggingExternal = true;
        popupContent.style.background = isDarkMode() ? "#2a2a2a" : "#f0f8ff";
        popupContent.style.border = "2px dashed #007bff";
      }
    });

    popupContent.addEventListener("dragleave", (e) => {
      if (e.target === popupContent) {
        const colors = getThemeColors();
        popupContent.style.background = colors.background;
        popupContent.style.border = "none";
        isDraggingExternal = false;
      }
    });

    popupContent.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();

      const colors = getThemeColors();
      popupContent.style.background = colors.background;
      popupContent.style.border = "none";

      const draggedItem = shadowRoot.querySelector(
        '.ext-draggable-item[style*="opacity: 0.5"]'
      );

      if (!draggedItem || isDraggingExternal) {
        const droppedText =
          e.dataTransfer.getData("text/plain") ||
          e.dataTransfer.getData("text");
        if (droppedText && droppedText.trim()) {
          createItemFromExternalText(droppedText.trim());
        }
      }

      isDraggingExternal = false;
    });
  }

  function createItemFromExternalText(text) {
    if (editingKey) {
      alert("Please save or cancel the current edit first");
      return;
    }

    isAddingNew = true;
    pendingTitle = text;
    updatePopupContent();

    const suggestedKey =
      "item_" +
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .substring(0, 30);

    setTimeout(() => {
      const keyInput = shadowRoot.getElementById("ext-new-key");
      const descInput = shadowRoot.getElementById("ext-new-content");
      if (keyInput) keyInput.textContent = suggestedKey;
      if (descInput) descInput.focus();
    }, 100);
  }

  function updatePopupContent() {
    if (!shadowRoot) return;

    const itemsContainer = shadowRoot.getElementById("ext-draggable-items");
    const addNewContainer = shadowRoot.getElementById("ext-add-new-container");
    if (!itemsContainer) return;

    const colors = getThemeColors();

    // Clear containers
    addNewContainer.innerHTML = "";
    itemsContainer.innerHTML = "";

    // Add new form if active
    if (isAddingNew) {
      addNewContainer.appendChild(createAddNewForm(colors, pendingTitle));
    }

    // Add items
    Object.entries(pagecontent).forEach(([key, value]) => {
      if (editingKey === key) {
        itemsContainer.appendChild(
          createEditForm(key, value.title, value.description, colors)
        );
      } else {
        itemsContainer.appendChild(
          createViewItem(key, value.title, value.description, colors)
        );
      }
    });
  }

  function createAddNewForm(colors, prefillTitle = "") {
    const form = document.createElement("div");
    form.className = "ext-form";

    const header = document.createElement("div");
    header.className = "ext-form-header";
    header.textContent = "➕ Add New Item";
    form.appendChild(header);

    // Key field
    const keyGroup = document.createElement("div");
    keyGroup.className = "ext-field-group";
    const keyLabel = document.createElement("label");
    keyLabel.className = "ext-label";
    keyLabel.textContent = "Unique Key:";
    keyGroup.appendChild(keyLabel);
    const keyDiv = document.createElement("div");
    keyDiv.id = "ext-new-key";
    keyDiv.className = "ext-editable";
    keyDiv.contentEditable = "true";
    keyDiv.setAttribute("data-placeholder", "e.g., cover_letter_python");
    keyGroup.appendChild(keyDiv);
    form.appendChild(keyGroup);

    // Name field
    const nameGroup = document.createElement("div");
    nameGroup.className = "ext-field-group";
    const nameLabel = document.createElement("label");
    nameLabel.className = "ext-label";
    nameLabel.textContent = "Display Name:";
    nameGroup.appendChild(nameLabel);
    const nameDiv = document.createElement("div");
    nameDiv.id = "ext-new-name";
    nameDiv.className = "ext-editable";
    nameDiv.contentEditable = "true";
    nameDiv.textContent = prefillTitle;
    nameDiv.setAttribute("data-placeholder", "What to display");
    nameGroup.appendChild(nameDiv);
    form.appendChild(nameGroup);

    // Content field
    const contentGroup = document.createElement("div");
    contentGroup.className = "ext-field-group";
    const contentLabel = document.createElement("label");
    contentLabel.className = "ext-label";
    contentLabel.textContent = "Content/Answer:";
    contentGroup.appendChild(contentLabel);
    const contentDiv = document.createElement("div");
    contentDiv.id = "ext-new-content";
    contentDiv.className = "ext-editable ext-editable-large";
    contentDiv.contentEditable = "true";
    contentDiv.setAttribute(
      "data-placeholder",
      "Your answer or content here..."
    );
    contentGroup.appendChild(contentDiv);
    form.appendChild(contentGroup);

    const btnContainer = document.createElement("div");
    btnContainer.className = "ext-form-buttons";

    const saveBtn = document.createElement("button");
    saveBtn.textContent = "Add Item";
    saveBtn.className = "ext-btn-save";
    saveBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      saveNewItem();
    };

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "Cancel";
    cancelBtn.className = "ext-btn-cancel";
    cancelBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      cancelAddNew();
    };

    btnContainer.appendChild(saveBtn);
    btnContainer.appendChild(cancelBtn);
    form.appendChild(btnContainer);

    return form;
  }

  function createEditForm(key, title, description, colors) {
    const form = document.createElement("div");
    form.className = "ext-form";
    form.style.borderColor = "#007bff";

    const header = document.createElement("div");
    header.className = "ext-form-header";
    header.textContent = "✏️ Editing";
    form.appendChild(header);

    // Name field
    const nameGroup = document.createElement("div");
    nameGroup.className = "ext-field-group";
    const nameLabel = document.createElement("label");
    nameLabel.className = "ext-label";
    nameLabel.textContent = "Display Name:";
    nameGroup.appendChild(nameLabel);
    const nameDiv = document.createElement("div");
    nameDiv.id = `ext-edit-name-${key}`;
    nameDiv.className = "ext-editable";
    nameDiv.contentEditable = "true";
    nameDiv.textContent = title;
    nameDiv.setAttribute("data-placeholder", "Display Name");
    nameGroup.appendChild(nameDiv);
    form.appendChild(nameGroup);

    // Content field
    const contentGroup = document.createElement("div");
    contentGroup.className = "ext-field-group";
    const contentLabel = document.createElement("label");
    contentLabel.className = "ext-label";
    contentLabel.textContent = "Content/Answer:";
    contentGroup.appendChild(contentLabel);
    const contentDiv = document.createElement("div");
    contentDiv.id = `ext-edit-content-${key}`;
    contentDiv.className = "ext-editable ext-editable-large";
    contentDiv.contentEditable = "true";
    contentDiv.textContent = description;
    contentDiv.setAttribute("data-placeholder", "Content");
    contentGroup.appendChild(contentDiv);
    form.appendChild(contentGroup);

    const btnContainer = document.createElement("div");
    btnContainer.className = "ext-form-buttons";

    const saveBtn = document.createElement("button");
    saveBtn.textContent = "Save";
    saveBtn.className = "ext-btn-save";
    saveBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      saveEdit(key);
    };

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "Cancel";
    cancelBtn.className = "ext-btn-cancel";
    cancelBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      cancelEdit();
    };

    btnContainer.appendChild(saveBtn);
    btnContainer.appendChild(cancelBtn);
    form.appendChild(btnContainer);

    return form;
  }

  function createViewItem(key, title, description, colors) {
    const item = document.createElement("div");
    item.draggable = true;
    item.setAttribute("data-key", key);
    item.setAttribute("data-title", title);
    item.setAttribute("data-description", description);
    item.className = "ext-draggable-item";

    const titleDiv = document.createElement("div");
    titleDiv.className = "ext-item-title";
    titleDiv.textContent = `📋 ${title}`;
    item.appendChild(titleDiv);

    const descDiv = document.createElement("div");
    descDiv.className = "ext-item-desc";
    descDiv.textContent = description;
    item.appendChild(descDiv);

    const btnContainer = document.createElement("div");
    btnContainer.className = "ext-item-buttons";

    const copyBtn = document.createElement("button");
    copyBtn.textContent = "Copy";
    copyBtn.className = "ext-btn-copy";
    copyBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      navigator.clipboard.writeText(description);
      copyBtn.textContent = "✓ Copied!";
      setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1500);
    };

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "ext-btn-edit";
    editBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      startEdit(key);
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "ext-btn-delete";
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      deleteItem(key);
    };

    btnContainer.appendChild(copyBtn);
    btnContainer.appendChild(editBtn);
    btnContainer.appendChild(deleteBtn);
    item.appendChild(btnContainer);

    // Drag listeners
    item.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", description);
      e.dataTransfer.setData("text/title", title);
      e.dataTransfer.effectAllowed = "copy";
      item.style.opacity = "0.5";
    });

    item.addEventListener("dragend", () => {
      item.style.opacity = "1";
    });

    return item;
  }

  function toggleAddNew() {
    if (editingKey) {
      alert("Please save or cancel the current edit first");
      return;
    }
    isAddingNew = !isAddingNew;
    pendingTitle = "";
    updatePopupContent();
    if (isAddingNew) {
      setTimeout(() => {
        const input = shadowRoot.getElementById("ext-new-key");
        if (input) input.focus();
      }, 150);
    }
  }

  function cancelAddNew() {
    isAddingNew = false;
    pendingTitle = "";
    updatePopupContent();
  }

  function saveNewItem() {
    const key = shadowRoot.getElementById("ext-new-key").textContent.trim();
    const title = shadowRoot.getElementById("ext-new-name").textContent.trim();
    const description = shadowRoot
      .getElementById("ext-new-content")
      .textContent.trim();

    if (!key || !title || !description) {
      alert("Please fill in all fields");
      return;
    }

    if (pagecontent[key]) {
      alert("This key already exists. Please use a different key.");
      return;
    }

    pagecontent[key] = { title, description };
    isAddingNew = false;
    pendingTitle = "";
    saveContent();
    updatePopupContent();
  }

  function startEdit(key) {
    if (isAddingNew) {
      alert("Please save or cancel the new item first");
      return;
    }
    if (editingKey) {
      alert("Please save or cancel the current edit first");
      return;
    }
    editingKey = key;
    updatePopupContent();
    setTimeout(() => {
      const input = shadowRoot.getElementById(`ext-edit-name-${key}`);
      if (input) input.focus();
    }, 150);
  }

  function cancelEdit() {
    editingKey = null;
    updatePopupContent();
  }

  function saveEdit(key) {
    const title = shadowRoot
      .getElementById(`ext-edit-name-${key}`)
      .textContent.trim();
    const description = shadowRoot
      .getElementById(`ext-edit-content-${key}`)
      .textContent.trim();

    if (!title || !description) {
      alert("Please fill in all fields");
      return;
    }

    pagecontent[key] = { title, description };
    editingKey = null;
    saveContent();
    updatePopupContent();
  }

  function deleteItem(key) {
    const item = pagecontent[key];
    if (!item) return;

    if (confirm(`Are you sure you want to delete "${item.title}"?`)) {
      delete pagecontent[key];
      saveContent();
      updatePopupContent();
    }
  }

  function updatePopupWidth() {
    if (!shadowRoot) return;
    const popupContent = shadowRoot.getElementById("ext-popup-content");
    if (popupContent) {
      const width = getInverseWidth();
      popupContent.style.width = `${width}px`;
    }
  }

  function removePopup() {
    const container = document.getElementById("my-extension-shadow-host");
    if (container) container.remove();
    shadowRoot = null;
    editingKey = null;
    isAddingNew = false;
    pendingTitle = "";
  }

  window.addEventListener("resize", () => {
    if (shadowRoot) {
      updatePopupWidth();
    }
  });

  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => {
      if (shadowRoot) {
        removePopup();
        showPopup();
      }
    });

  const observer = new MutationObserver(checkModalClass);
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
})(); // End of IIFE

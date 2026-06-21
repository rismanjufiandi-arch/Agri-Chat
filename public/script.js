/**
 * Chatbot Frontend Script
 * Handles chat form submission, message display, and API communication with backend
 */

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
  // ============================================================================
  // Configuration
  // ============================================================================
  const CONFIG = {
    userInputId: 'user-input',
    sendBtnClass: 'send-btn',
    chatBoxId: 'chat-box',
    apiEndpoint: '/api/chat',
    thinkingMessage: 'Thinking...',
    errorMessage: 'Failed to get response from server.',
  };

  // ============================================================================
  // State Management
  // ============================================================================
  let conversation = []; // Maintains multi-turn conversation history
  let isWaitingForResponse = false; // Prevents double submissions

  // ============================================================================
  // DOM References
  // ============================================================================
  const userInput = document.getElementById(CONFIG.userInputId);
  const sendBtn = document.querySelector('.' + CONFIG.sendBtnClass);
  const chatBox = document.getElementById(CONFIG.chatBoxId);

  // Debug logging
  console.log('Agri Chat initialized');
  console.log('User Input:', userInput);
  console.log('Send Button:', sendBtn);
  console.log('Chat Box:', chatBox);

  // ============================================================================
  // Helper Functions
  // ============================================================================

  /**
   * Creates and appends a message to the chat box
   * @param {string} text - The message text
   * @param {string} role - Either 'user' or 'bot'
   * @param {string} [elementId] - Optional ID for updating message later
   */
  function addMessageToChat(text, role, elementId = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = text;
    
    messageDiv.appendChild(contentDiv);
    
    if (elementId) {
      contentDiv.id = elementId;
    }
    
    chatBox.appendChild(messageDiv);
    // Auto-scroll to bottom
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  /**
   * Converts simple markdown to HTML
   * Supports: bold, italic, code, code blocks, lists, headers
   * @param {string} text - The markdown text
   * @returns {string} HTML string
   */
  function markdownToHtml(text) {
    let html = text;

    // Headers (# → h2, ## → h3, etc.)
    html = html.replace(/^### (.*?)$/gm, '<h4>$1</h4>');
    html = html.replace(/^## (.*?)$/gm, '<h3>$1</h3>');
    html = html.replace(/^# (.*?)$/gm, '<h2>$1</h2>');

    // Code blocks (```code```)
    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

    // Inline code (`code`)
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bold (**text**)
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Italic (*text*)
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Numbered lists (1., 2., 3., etc.)
    html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');
    
    // Bullet lists (- item)
    html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
    
    // Wrap consecutive list items in ul
    html = html.replace(/(<li>.*?<\/li>)/s, '<ul>$1</ul>');
    html = html.replace(/<\/ul>\s*<ul>/g, '');

    // Double line breaks → paragraph separation
    html = html.replace(/\n\n+/g, '</p><p>');
    
    // Single line breaks → br
    html = html.replace(/\n/g, '<br>');
    
    // Wrap in paragraph
    html = '<p>' + html + '</p>';
    html = html.replace(/<p><h/g, '<h');
    html = html.replace(/<\/h\d+><\/p>/g, '</h>');
    html = html.replace(/<p><ul/g, '<ul');
    html = html.replace(/<\/ul><\/p>/g, '</ul>');
    html = html.replace(/<p><pre/g, '<pre');
    html = html.replace(/<\/pre><\/p>/g, '</pre>');

    return html;
  }

  /**
   * Updates an existing message in the chat box
   * @param {string} elementId - The ID of the message element to update
   * @param {string} newText - The new text content
   * @param {boolean} [isMarkdown=false] - Whether to parse as markdown
   */
  function updateMessage(elementId, newText, isMarkdown = false) {
    const messageElement = document.getElementById(elementId);
    if (messageElement) {
      // Remove loading class from parent
      const parentMessage = messageElement.closest('.message');
      if (parentMessage) {
        parentMessage.classList.remove('loading');
      }
      
      if (isMarkdown) {
        messageElement.innerHTML = markdownToHtml(newText);
      } else {
        messageElement.textContent = newText;
      }
      chatBox.scrollTop = chatBox.scrollHeight;
    }
  }

  /**
   * Builds the request payload for the API
   * @returns {Object} The conversation payload
   */
  function buildRequestPayload() {
    return {
      conversation: conversation,
    };
  }

  /**
   * Sends a message to the backend API
   * @param {Object} payload - The request payload
   * @returns {Promise<Object>} The response from the server
   */
  async function sendMessageToAPI(payload) {
    const response = await fetch(CONFIG.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  }

  /**
   * Handles the chat form submission
   * @param {Event} event - The form submission event
   */
  async function handleFormSubmit(event) {
    if (event && event.preventDefault) {
      event.preventDefault();
    }

    // Prevent double submission
    if (isWaitingForResponse) {
      console.log('Already waiting for response');
      return;
    }

    const userMessage = userInput.value.trim();
    console.log('User message:', userMessage);

    // Validate input
    if (!userMessage) {
      console.log('Empty message');
      return;
    }

    // Set waiting flag
    isWaitingForResponse = true;

    // Add user message to chat
    addMessageToChat(userMessage, 'user');

    // Add user message to conversation history
    conversation.push({
      role: 'user',
      text: userMessage,
    });

    // Clear input field
    userInput.value = '';
    userInput.focus();

    // Show loading animation with a unique ID so we can replace it later
    const thinkingMessageId = `bot-message-${Date.now()}`;
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot loading';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.id = thinkingMessageId;
    
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'loader';
    loaderDiv.innerHTML = `
      <div class="loader-dot"></div>
      <div class="loader-dot"></div>
      <div class="loader-dot"></div>
    `;
    
    contentDiv.appendChild(loaderDiv);
    messageDiv.appendChild(contentDiv);
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
      // Build and send request payload
      const payload = buildRequestPayload();
      console.log('Sending payload:', payload);
      
      const response = await sendMessageToAPI(payload);
      console.log('API Response:', response);

      // Validate response
      if (!response.result || response.result.trim() === '') {
        throw new Error('Empty response from server');
      }

      const botMessage = response.result;

      // Update conversation history with bot response
      conversation.push({
        role: 'model',
        text: botMessage,
      });

      // Replace loading animation with actual response (with markdown support)
      updateMessage(thinkingMessageId, botMessage, true);

    } catch (error) {
      // Log error for debugging
      console.error('Error sending message:', error);

      // Show error message to user
      updateMessage(thinkingMessageId, CONFIG.errorMessage);

      // Remove the last user message from conversation on error to keep it in sync
      conversation.pop();

    } finally {
      // Reset waiting flag to allow next submission
      isWaitingForResponse = false;

      // Focus back on input for better UX
      userInput.focus();
    }
  }

  // ============================================================================
  // Event Listeners
  // ============================================================================
  if (sendBtn) {
    console.log('Attaching click listener to send button');
    sendBtn.addEventListener('click', function(e) {
      console.log('Send button clicked');
      handleFormSubmit(e);
    });
  } else {
    console.error('Send button not found!');
  }

  // Allow Enter key to send message
  if (userInput) {
    console.log('Attaching keypress listener to input');
    userInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        console.log('Enter key pressed');
        e.preventDefault();
        handleFormSubmit({ preventDefault: () => {} });
      }
    });
  } else {
    console.error('User input not found!');
  }

  // ============================================================================
  // Initialization
  // ============================================================================
  if (userInput) {
    userInput.focus();
    console.log('Chat initialized and ready!');
  }
});

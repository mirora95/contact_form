(function() {
    // ----- DOM elements -----
    const form = document.getElementById('contactForm');
    const nameInput = document.getElementById('fullname');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const messageInput = document.getElementById('message');
    const contactRadios = document.getElementsByName('contactMethod');
    const inquirySelect = document.getElementById('inquiry');
    const errorDiv = document.getElementById('errorDisplay');
    const previewBtn = document.getElementById('previewBtn');
    const previewContainer = document.getElementById('previewContainer');
    const previewContent = document.getElementById('previewContent');

    // ----- helper: get selected radio value -----
    function getSelectedContactMethod() {
        for (let radio of contactRadios) {
            if (radio.checked) return radio.value;
        }
        return 'Email'; // fallback (first is checked by default)
    }

    // ----- validation function (returns array of error messages) -----
    function validateForm() {
        let errors = [];

        // 1. all text fields filled (name, email, phone, message)
        const nameVal = nameInput.value.trim();
        const emailVal = emailInput.value.trim();
        const phoneVal = phoneInput.value.trim();
        const msgVal = messageInput.value.trim();

        if (!nameVal) errors.push('• Full name is required.');
        if (!emailVal) errors.push('• Email address is required.');
        if (!phoneVal) errors.push('• Phone number is required.');
        if (!msgVal) errors.push('• Message cannot be empty.');

        // 2. email format (if not empty)
        if (emailVal) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // basic email format
            if (!emailRegex.test(emailVal)) {
                errors.push('• Please enter a valid email (e.g., name@domain.com).');
            }
        }

        // 3. phone number: only digits, exactly 10
        if (phoneVal) {
            const digitsOnly = phoneVal.replace(/\D/g, '');
            if (digitsOnly.length !== 10) {
                errors.push('• Phone number must contain exactly 10 digits (0-9).');
            } else {
                // optional: update the field to stripped digits (clean)
                phoneInput.value = digitsOnly; // show clean version
            }
        }

        return errors;
    }

    // ----- display errors (returns true if valid) -----
    function isFormValid(showErrors = true) {
        const errors = validateForm();
        if (errors.length > 0) {
            if (showErrors) {
                errorDiv.style.display = 'block';
                errorDiv.innerHTML = errors.join('<br>');
            } else {
                errorDiv.style.display = 'none';
            }
            return false;
        } else {
            errorDiv.style.display = 'none';
            return true;
        }
    }

    // ----- build query string from current form data (for GET preview) -----
    function buildQueryString() {
        const name = encodeURIComponent(nameInput.value.trim());
        const email = encodeURIComponent(emailInput.value.trim());
        const phone = encodeURIComponent(phoneInput.value.trim().replace(/\D/g, '')); // digits only
        const message = encodeURIComponent(messageInput.value.trim());
        const contact = encodeURIComponent(getSelectedContactMethod());
        const inquiry = encodeURIComponent(inquirySelect.value);

        return `?name=${name}&email=${email}&phone=${phone}&message=${message}&contactMethod=${contact}&inquiryType=${inquiry}`;
    }

    // ----- populate form fields from URL parameters (GET) -----
    function populateFromQueryParams() {
        const params = new URLSearchParams(window.location.search);
        if (params.size === 0) return false; // no preview data

        // set form fields
        if (params.has('name')) nameInput.value = params.get('name');
        if (params.has('email')) emailInput.value = params.get('email');
        if (params.has('phone')) phoneInput.value = params.get('phone');
        if (params.has('message')) messageInput.value = params.get('message');

        // set radio (contact method)
        const contactMethod = params.get('contactMethod');
        if (contactMethod) {
            for (let radio of contactRadios) {
                if (radio.value === contactMethod) {
                    radio.checked = true;
                    break;
                }
            }
        }

        // set select
        if (params.has('inquiryType')) {
            inquirySelect.value = params.get('inquiryType');
        }

        return true; // preview data existed
    }

    // ----- update preview container with data from URL (or current form) -----
    function renderPreviewFromParams() {
        const params = new URLSearchParams(window.location.search);
        if (params.size === 0) {
            previewContainer.style.display = 'none';
            return;
        }

        // build preview HTML
        let html = '';
        html += `<p><strong>Name:</strong> ${escapeHTML(params.get('name') || '')}</p>`;
        html += `<p><strong>Email:</strong> ${escapeHTML(params.get('email') || '')}</p>`;
        html += `<p><strong>Phone:</strong> ${escapeHTML(params.get('phone') || '')}</p>`;
        html += `<p><strong>Message:</strong> ${escapeHTML(params.get('message') || '')}</p>`;
        html += `<p><strong>Contact method:</strong> ${escapeHTML(params.get('contactMethod') || 'Email')}</p>`;
        html += `<p><strong>Inquiry type:</strong> ${escapeHTML(params.get('inquiryType') || 'General Inquiry')}</p>`;

        previewContent.innerHTML = html;
        previewContainer.style.display = 'block';
    }

    // simple escape for innerHTML safety
    function escapeHTML(str) {
        return String(str).replace(/[&<>"]/g, function(m) {
            if (m === '&') return '&amp;';
            if (m === '<') return '&lt;';
            if (m === '>') return '&gt;';
            if (m === '"') return '&quot;';
            return m;
        });
    }

    // ----- PREVIEW button (GET method) -----
    previewBtn.addEventListener('click', function(e) {
        e.preventDefault();

        // validate before preview
        if (!isFormValid(true)) {
            // errors shown, do not proceed with preview
            return;
        }

        // clean phone digits once more
        const phoneRaw = phoneInput.value.trim();
        phoneInput.value = phoneRaw.replace(/\D/g, '');

        // build query and navigate (GET request)
        const query = buildQueryString();
        window.location.href = window.location.pathname + query; // reload with GET params
    });

    // ----- POST submit with validation -----
    form.addEventListener('submit', function(e) {
        // validate first
        if (!isFormValid(true)) {
            e.preventDefault(); // stop POST if invalid
            return false;
        }

        // optional: clean phone again before actual POST
        const phoneRaw = phoneInput.value.trim();
        phoneInput.value = phoneRaw.replace(/\D/g, '');

        // if valid, form will submit via POST to https://httpbin.org/post
        // (you'll see the JSON response in a new page – that's the POST echo)
        return true;
    });

    // ----- on page load: check for GET params, populate and show preview -----
    window.addEventListener('load', function() {
        const hasParams = populateFromQueryParams();
        if (hasParams) {
            renderPreviewFromParams();
            // optional: clear any old errors after preview load
            errorDiv.style.display = 'none';
        } else {
            previewContainer.style.display = 'none';
        }

        // If you want to keep phone clean on any blur, we can add a small handler
        phoneInput.addEventListener('blur', function() {
            let digits = phoneInput.value.replace(/\D/g, '');
            if (digits.length > 10) digits = digits.slice(0, 10); // trim extra
            phoneInput.value = digits;
        });
    });

    // realtime phone formatting on input (optional but helpful)
    phoneInput.addEventListener('input', function() {
        // only allow digits while typing (strip non-digits immediately)
        this.value = this.value.replace(/\D/g, '');
    });
})();
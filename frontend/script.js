const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const resultsSection = document.getElementById('results');
const loadingOverlay = document.getElementById('loading-overlay');

// API Endpoint
const API_URL = '/analyze';

// Drag & Drop Handlers
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
});

async function handleFile(file) {
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    
    if (!validTypes.includes(file.type) && !file.name.endsWith('.docx')) {
        alert('Please upload a PDF or DOCX file.');
        return;
    }

    // Show loading state
    loadingOverlay.classList.remove('hidden');
    resultsSection.classList.add('hidden');

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to analyze resume');
        }

        const data = await response.json();
        displayResults(data);
    } catch (error) {
        console.error('Error:', error);
        alert(`Analysis failed: ${error.message}. Ensure the backend is running and your API key is set.`);
    } finally {
        loadingOverlay.classList.add('hidden');
    }
}

function displayResults(data) {
    // 1. Update Score Circle
    const scorePath = document.getElementById('score-path');
    const scoreText = document.getElementById('score-text');
    const score = data.ats_score || 0;
    
    scorePath.style.strokeDasharray = `${score}, 100`;
    scoreText.textContent = `${score}%`;

    // 2. Update Summary
    document.getElementById('improved-summary').textContent = data.improved_summary || "No summary generated.";

    // 3. Populate Lists
    populateList('feedback-list', data.feedback);
    
    // Support both 'suggestions' and 'improvement_suggestions' keys
    const suggestions = data.suggestions || data.improvement_suggestions || [];
    populateList('suggestions-list', suggestions);

    // 4. Populate Keywords
    const keywordsContainer = document.getElementById('keywords-container');
    keywordsContainer.innerHTML = '';
    if (data.keyword_gaps && data.keyword_gaps.length > 0) {
        data.keyword_gaps.forEach(kw => {
            const tag = document.createElement('span');
            tag.className = 'keyword-tag';
            tag.textContent = kw;
            keywordsContainer.appendChild(tag);
        });
    } else {
        keywordsContainer.innerHTML = '<p class="file-hint">No significant keyword gaps found!</p>';
    }

    // Show Results
    resultsSection.classList.remove('hidden');
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}

function populateList(elementId, items) {
    const list = document.getElementById(elementId);
    list.innerHTML = '';
    if (items && items.length > 0) {
        items.forEach(item => {
            const li = document.createElement('li');
            if (typeof item === 'object' && item !== null) {
                // If it's an object, try to find a meaningful text key or join all values
                li.textContent = item.suggestion || item.item || item.text || item.description || Object.values(item).join(': ');
            } else {
                li.textContent = item;
            }
            list.appendChild(li);
        });
    } else {
        const li = document.createElement('li');
        li.textContent = "No data available.";
        list.appendChild(li);
    }
}

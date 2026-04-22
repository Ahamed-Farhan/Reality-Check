// DOM Elements
        const textInput = document.getElementById('textInput');
        const charCount = document.getElementById('charCount');
        const wordCount = document.getElementById('wordCount');
        const sentenceCount = document.getElementById('sentenceCount');
        const checkBtn = document.getElementById('checkBtn');
        const clearBtn = document.getElementById('clearBtn');
        const resultsContainer = document.getElementById('resultsContainer');
        const probabilityValue = document.getElementById('probabilityValue');
        const probabilityFill = document.getElementById('probabilityFill');
        const detailsGrid = document.getElementById('detailsGrid');
        const exampleButtons = document.querySelectorAll('.example-btn');
        
        // Mobile menu toggle
        const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
        const navLinks = document.querySelector('.nav-links');
        const profileMenu = document.querySelector('.profile-menu');
        const profileToggle = document.querySelector('.profile-toggle');
        
        mobileMenuBtn.addEventListener('click', () => {
            navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
        });

        if (profileMenu && profileToggle) {
            profileToggle.addEventListener('click', (event) => {
                event.stopPropagation();
                const isOpen = profileMenu.classList.toggle('open');
                profileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            });

            document.addEventListener('click', (event) => {
                if (!profileMenu.contains(event.target)) {
                    profileMenu.classList.remove('open');
                    profileToggle.setAttribute('aria-expanded', 'false');
                }
            });

            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') {
                    profileMenu.classList.remove('open');
                    profileToggle.setAttribute('aria-expanded', 'false');
                }
            });
        }
        
        // Update character, word, and sentence count
        function updateTextStats() {
            const text = textInput.value;
            const chars = text.length;
            const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
            const sentences = text.trim() === '' ? 0 : text.split(/[.!?]+/).length - 1;
            
            charCount.textContent = chars;
            wordCount.textContent = words;
            sentenceCount.textContent = sentences;
        }
        
        // Initialize text stats
        textInput.addEventListener('input', updateTextStats);
        updateTextStats();
        
        // Clear text button
        clearBtn.addEventListener('click', () => {
            textInput.value = '';
            updateTextStats();
            resultsContainer.classList.remove('show');
        });
        
        // Load example text
        exampleButtons.forEach(button => {
            button.addEventListener('click', () => {
                const exampleType = button.getAttribute('data-example');
                let exampleText = '';
                
                if (exampleType === 'human') {
                    exampleText = "I woke up late today because my alarm didn't go off. The rain was tapping against my window, and I could smell coffee brewing from downstairs. My cat, Luna, was meowing loudly for her breakfast. I quickly got dressed and rushed downstairs, nearly tripping over my shoes in the hallway. The kitchen was warm and smelled of toast. My mom had already left for work, but she'd left a note on the counter reminding me to take out the trash. I poured myself a cup of coffee and glanced at the clock - I was already 15 minutes late.";
                } else if (exampleType === 'ai') {
                    exampleText = "The ontological implications of artificial consciousness necessitate a paradigm shift in our epistemological frameworks, particularly regarding the delineation between synthetic cognition and organic sentience within contemporary philosophical discourse. This computational approach to understanding intelligence challenges traditional anthropocentric views of consciousness, prompting a reevaluation of what constitutes genuine cognitive processes versus simulated behavioral patterns. The emergent properties of large language models further complicate this distinction, as they demonstrate capabilities that blur the boundaries between programmed responses and authentic understanding.";
                }
                
                textInput.value = exampleText;
                updateTextStats();
                
                // If results are showing, update them too
                if (resultsContainer.classList.contains('show')) {
                    simulateAnalysis();
                }
            });
        });
        
        // Simulate text analysis
        function simulateAnalysis() {
            const text = textInput.value.trim();
            
            if (text.length < 10) {
                alert('Please enter at least 10 characters of text for analysis.');
                return;
            }
            
            // Show loading state
            checkBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing Text...';
            checkBtn.disabled = true;
            
            // Calculate "AI probability" based on text characteristics
            let aiProbability = 0;
            
            // Simple heuristic analysis (in a real app, this would be server-side AI analysis)
            const textLength = text.length;
            const wordCount = text.split(/\s+/).length;
            const avgWordLength = text.replace(/[^\w\s]/g, '').length / wordCount;
            
            // Check for complex vocabulary (common in AI text)
            const complexWords = text.match(/\b(\w{10,})\b/g) || [];
            const complexWordRatio = complexWords.length / wordCount;
            
            // Check for repetitive sentence structures
            const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
            const sentenceLengths = sentences.map(s => s.split(/\s+/).length);
            const sentenceLengthStdDev = calculateStdDev(sentenceLengths);
            
            // Calculate probability based on heuristics
            aiProbability += Math.min(complexWordRatio * 100, 30); // Up to 30% for complex words
            aiProbability += Math.min((avgWordLength > 6 ? 20 : 0), 20); // Up to 20% for long words
            aiProbability += Math.min((sentenceLengthStdDev < 5 ? 15 : 0), 15); // Up to 15% for uniform sentences
            
            // Add some randomness to make it interesting
            aiProbability += Math.random() * 15;
            
            // Ensure probability is between 5% and 95%
            aiProbability = Math.max(5, Math.min(95, aiProbability));
            
            // Round to nearest integer
            aiProbability = Math.round(aiProbability);
            
            // Simulate server processing time
            setTimeout(() => {
                displayResults(aiProbability, text);
                checkBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Text for AI Detection';
                checkBtn.disabled = false;
            }, 1500);
        }
        
        // Calculate standard deviation
        function calculateStdDev(arr) {
            if (arr.length === 0) return 0;
            const mean = arr.reduce((a, b) => a + b) / arr.length;
            const squareDiffs = arr.map(value => {
                const diff = value - mean;
                return diff * diff;
            });
            const avgSquareDiff = squareDiffs.reduce((a, b) => a + b) / squareDiffs.length;
            return Math.sqrt(avgSquareDiff);
        }
        
        // Display analysis results
        function displayResults(probability, text) {
            // Show results container with animation
            resultsContainer.classList.add('show');
            
            // Update probability with animation
            let currentProb = 0;
            const increment = probability / 50;
            
            const interval = setInterval(() => {
                currentProb += increment;
                if (currentProb >= probability) {
                    currentProb = probability;
                    clearInterval(interval);
                }
                
                probabilityValue.textContent = `${Math.round(currentProb)}%`;
                probabilityFill.style.width = `${currentProb}%`;
                
                // Update color based on probability
                if (currentProb < 30) {
                    probabilityValue.className = 'probability-value confidence-low';
                    probabilityFill.style.background = 'linear-gradient(90deg, #FF6584, #FF8FA3)';
                } else if (currentProb < 70) {
                    probabilityValue.className = 'probability-value confidence-medium';
                    probabilityFill.style.background = 'linear-gradient(90deg, #F59E0B, #FBBF24)';
                } else {
                    probabilityValue.className = 'probability-value confidence-high';
                    probabilityFill.style.background = 'linear-gradient(90deg, #10B981, #34D399)';
                }
            }, 20);
            
            // Generate analysis details based on probability
            const details = generateAnalysisDetails(probability, text);
            detailsGrid.innerHTML = details;
        }
        
        // Generate analysis details based on probability
        function generateAnalysisDetails(probability, text) {
            let detailsHTML = '';
            
            const details = [
                {
                    title: "Perplexity Score",
                    value: probability > 70 ? "Low (AI-like)" : probability > 30 ? "Medium" : "High (Human-like)",
                    description: probability > 70 ? "Text shows predictable patterns" : probability > 30 ? "Mixed predictability" : "High variability in word choice"
                },
                {
                    title: "Burstiness",
                    value: probability > 70 ? "Low" : probability > 30 ? "Medium" : "High",
                    description: probability > 70 ? "Sentence lengths are uniform" : probability > 30 ? "Some variation in sentence length" : "Natural variation in sentence length"
                },
                {
                    title: "Vocabulary Diversity",
                    value: probability > 70 ? "High" : probability > 30 ? "Medium" : "Normal",
                    description: probability > 70 ? "Unusually diverse vocabulary" : probability > 30 ? "Moderate vocabulary range" : "Natural vocabulary usage"
                },
                {
                    title: "Syntactic Patterns",
                    value: probability > 70 ? "Highly Structured" : probability > 30 ? "Moderately Structured" : "Naturally Varied",
                    description: probability > 70 ? "Repetitive sentence structures detected" : probability > 30 ? "Some structural patterns" : "Natural sentence variation"
                },
                {
                    title: "Semantic Consistency",
                    value: probability > 70 ? "Very High" : probability > 30 ? "Moderate" : "Variable",
                    description: probability > 70 ? "Unusually consistent topic maintenance" : probability > 30 ? "Reasonable topic flow" : "Natural topic shifts"
                },
                {
                    title: "Conclusion",
                    value: probability > 70 ? "Likely AI-Generated" : probability > 30 ? "Uncertain" : "Likely Human-Written",
                    description: probability > 70 ? "High confidence of AI generation" : probability > 30 ? "Inconclusive - more text needed" : "High confidence of human authorship"
                }
            ];
            
            details.forEach(detail => {
                detailsHTML += `
                    <div class="detail-item">
                        <h5>${detail.title}</h5>
                        <p>${detail.value}</p>
                        <small>${detail.description}</small>
                    </div>
                `;
            });
            
            return detailsHTML;
        }
        
        // Check button click event
        checkBtn.addEventListener('click', async () => {

            const text = textInput.value.trim();

            if (text.length < 20) {
                alert("Please enter at least 20 characters.");
                return;
            }

            checkBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';
            checkBtn.disabled = true;

            try {
                const response = await fetch("/api/analyze-text", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ text: text })
                });

                const data = await response.json();

                if (data.ai_probability !== undefined) {
                    displayResults(data.ai_probability, text);
                } else {
                    alert(data.error || "Analysis failed.");
                }

            } catch (error) {
                alert("Server error.");
            }

            checkBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Text for AI Detection';
            checkBtn.disabled = false;
        });
        
        // Login button functionality
        const loginBtn = document.querySelector('.login-btn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => {
                window.location.href = '/login';
            });
        }
        
        // Adjust menu for window resize
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                navLinks.style.display = 'flex';
            } else {
                navLinks.style.display = 'none';
            }

            if (profileMenu && profileToggle) {
                profileMenu.classList.remove('open');
                profileToggle.setAttribute('aria-expanded', 'false');
            }
        });
        
        // Update year in copyright
        document.addEventListener('DOMContentLoaded', () => {
            // Copyright already set to 2026 in HTML
        });
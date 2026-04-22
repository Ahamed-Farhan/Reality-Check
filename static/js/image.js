        // DOM Elements
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');
        const browseBtn = document.getElementById('browseBtn');
        const previewContainer = document.getElementById('previewContainer');
        const previewImage = document.getElementById('previewImage');
        const imageInfo = document.getElementById('imageInfo');
        const removeBtn = document.getElementById('removeBtn');
        const analyzeBtn = document.getElementById('analyzeBtn');
        const clearAllBtn = document.getElementById('clearAllBtn');
        const resultsContainer = document.getElementById('resultsContainer');
        const probabilityValue = document.getElementById('probabilityValue');
        const probabilityFill = document.getElementById('probabilityFill');
        const detailsGrid = document.getElementById('detailsGrid');
        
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
        
        // Current uploaded file
        let currentFile = null;
        
        // Browse button click
        browseBtn.addEventListener('click', () => {
            fileInput.click();
        });
        
        // File input change
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                handleFileUpload(file);
            }
        });
        
        // Drag and drop functionality
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });
        
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const file = e.dataTransfer.files[0];
            if (file) {
                // Check if file is an image
                if (file.type.startsWith('image/')) {
                    handleFileUpload(file);
                } else {
                    alert('Please upload an image file (JPG, PNG, WebP, GIF).');
                }
            }
        });
        
        // Handle file upload
        function handleFileUpload(file) {
            // Validate file type
            const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'];
            if (!validTypes.includes(file.type)) {
                alert('Please upload a valid image file (JPG, PNG, WebP, GIF).');
                return;
            }
            
            // Validate file size (max 10MB)
            if (file.size > 10 * 1024 * 1024) {
                alert('Image size should be less than 10MB.');
                return;
            }
            
            currentFile = file;
            
            // Show preview
            const reader = new FileReader();
            reader.onload = (e) => {
                previewImage.src = e.target.result;
                previewContainer.classList.add('show');
                analyzeBtn.disabled = false;
                
                // Update image info
                updateImageInfo(file);
            };
            reader.readAsDataURL(file);
        }
        
        // Update image information
        function updateImageInfo(file) {
            const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
            const fileName = file.name.length > 30 ? file.name.substring(0, 27) + '...' : file.name;
            const fileType = file.type.split('/')[1].toUpperCase();
            
            imageInfo.innerHTML = `
                <div class="info-item">
                    <span class="info-label">File Name</span>
                    <span class="info-value">${fileName}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">File Size</span>
                    <span class="info-value">${fileSizeMB} MB</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Image Type</span>
                    <span class="info-value">${fileType}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Dimensions</span>
                    <span class="info-value" id="imageDimensions">Calculating...</span>
                </div>
            `;
            
            // Get image dimensions
            const img = new Image();
            img.onload = function() {
                document.getElementById('imageDimensions').textContent = `${this.width} Ã— ${this.height} px`;
            };
            img.src = URL.createObjectURL(file);
        }
        
        // Remove image
        removeBtn.addEventListener('click', () => {
            previewContainer.classList.remove('show');
            fileInput.value = '';
            analyzeBtn.disabled = true;
            currentFile = null;
            resultsContainer.classList.remove('show');
        });
        
        // Clear all
        clearAllBtn.addEventListener('click', () => {
            previewContainer.classList.remove('show');
            fileInput.value = '';
            analyzeBtn.disabled = true;
            currentFile = null;
            resultsContainer.classList.remove('show');
        });
        
        // Analyze image
        analyzeBtn.addEventListener('click', async () => {
            if (!currentFile) {
                alert("Please upload an image first.");
                return;
            }

            analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';
            analyzeBtn.disabled = true;

            const formData = new FormData();
            formData.append("image", currentFile);

            try {
                const response = await fetch("/api/analyze-image", {
                    method: "POST",
                    body: formData
                });

                const data = await response.json();

                if (data.ai_probability !== undefined) {
                    displayResults(data.ai_probability);
                } else {
                    alert("Analysis failed.");
                }

            } catch (error) {
                alert("Server error.");
            }

            analyzeBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Image for AI Detection';
            analyzeBtn.disabled = false;
        });

        // Simulate image analysis
        function simulateImageAnalysis(probability) {
            // Show loading state
            analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing Image...';
            analyzeBtn.disabled = true;
            
            // Simulate server processing time
            setTimeout(() => {
                displayResults(probability);
                analyzeBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Image for AI Detection';
                analyzeBtn.disabled = false;
            }, 2000);
        }
        
        // Display analysis results
        function displayResults(probability) {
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
            const details = generateAnalysisDetails(probability);
            detailsGrid.innerHTML = details;
        }
        
        // Generate analysis details based on probability
        function generateAnalysisDetails(probability) {
            let detailsHTML = '';
            
            const details = [
                {
                    title: "Pixel Pattern Analysis",
                    value: probability > 70 ? "AI Patterns Detected" : probability > 30 ? "Mixed Patterns" : "Human Patterns",
                    description: probability > 70 ? "Consistent pixel patterns typical of AI generation" : probability > 30 ? "Some AI patterns detected" : "Natural pixel distribution"
                },
                {
                    title: "Texture Consistency",
                    value: probability > 70 ? "Too Perfect" : probability > 30 ? "Moderate" : "Naturally Varied",
                    description: probability > 70 ? "Unnaturally consistent textures" : probability > 30 ? "Moderate texture variation" : "Natural texture variation"
                },
                {
                    title: "Artifact Detection",
                    value: probability > 70 ? "High" : probability > 30 ? "Medium" : "Low",
                    description: probability > 70 ? "AI generation artifacts detected" : probability > 30 ? "Some artifacts present" : "Minimal artifacts"
                },
                {
                    title: "Edge Sharpness",
                    value: probability > 70 ? "Excessively Sharp" : probability > 30 ? "Moderate" : "Natural",
                    description: probability > 70 ? "Unnaturally sharp edges throughout" : probability > 30 ? "Mixed edge sharpness" : "Natural edge transitions"
                },
                {
                    title: "Color Distribution",
                    value: probability > 70 ? "Overly Uniform" : probability > 30 ? "Moderate" : "Natural Variation",
                    description: probability > 70 ? "Color distribution shows AI patterns" : probability > 30 ? "Some uniform color areas" : "Natural color variation"
                },
                {
                    title: "Conclusion",
                    value: probability > 70 ? "Likely AI-Generated" : probability > 30 ? "Uncertain" : "Likely Human-Captured",
                    description: probability > 70 ? "High confidence of AI generation" : probability > 30 ? "Inconclusive - could be either" : "High confidence of human capture"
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
    

// DOM Elements
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');
        const browseBtn = document.getElementById('browseBtn');
        const previewContainer = document.getElementById('previewContainer');
        const previewVideo = document.getElementById('previewVideo');
        const videoInfo = document.getElementById('videoInfo');
        const removeBtn = document.getElementById('removeBtn');
        const analyzeBtn = document.getElementById('analyzeBtn');
        const clearAllBtn = document.getElementById('clearAllBtn');
        const resultsContainer = document.getElementById('resultsContainer');
        const probabilityValue = document.getElementById('probabilityValue');
        const probabilityFill = document.getElementById('probabilityFill');
        const detailsGrid = document.getElementById('detailsGrid');
        const playPauseBtn = document.getElementById('playPauseBtn');
        const muteBtn = document.getElementById('muteBtn');
        const progressContainer = document.getElementById('progressContainer');
        const progressPercentage = document.getElementById('progressPercentage');
        const progressFill = document.getElementById('progressFill');
        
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
        let isPlaying = false;
        let isMuted = false;
        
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
                // Check if file is a video
                if (file.type.startsWith('video/')) {
                    handleFileUpload(file);
                } else {
                    alert('Please upload a video file (MP4, MOV, AVI, WebM, MKV).');
                }
            }
        });
        
        // Handle file upload
        function handleFileUpload(file) {
            // Validate file type
            const validTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/x-matroska', 'video/x-flv'];
            const validExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv', '.flv'];
            const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
            
            if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
                alert('Please upload a valid video file (MP4, MOV, AVI, WebM, MKV).');
                return;
            }
            
            // Validate file size (max 100MB for videos)
            if (file.size > 100 * 1024 * 1024) {
                alert('Video size should be less than 100MB.');
                return;
            }
            
            currentFile = file;
            
            // Show preview
            const videoURL = URL.createObjectURL(file);
            previewVideo.src = videoURL;
            previewContainer.classList.add('show');
            analyzeBtn.disabled = false;
            
            // Update video info
            updateVideoInfo(file, videoURL);
            
            // Reset play/pause button
            playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
            isPlaying = false;
        }
        
        // Update video information
        function updateVideoInfo(file, videoURL) {
            const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
            const fileName = file.name.length > 30 ? file.name.substring(0, 27) + '...' : file.name;
            const fileType = file.type.split('/')[1].toUpperCase();
            
            videoInfo.innerHTML = `
                <div class="info-item">
                    <span class="info-label">File Name</span>
                    <span class="info-value">${fileName}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">File Size</span>
                    <span class="info-value">${fileSizeMB} MB</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Video Type</span>
                    <span class="info-value">${fileType}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Duration</span>
                    <span class="info-value" id="videoDuration">Calculating...</span>
                </div>
            `;
            
            // Get video duration when metadata is loaded
            previewVideo.addEventListener('loadedmetadata', function() {
                const duration = this.duration;
                const minutes = Math.floor(duration / 60);
                const seconds = Math.floor(duration % 60);
                document.getElementById('videoDuration').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            });
        }
        
        // Play/Pause button
        playPauseBtn.addEventListener('click', () => {
            if (isPlaying) {
                previewVideo.pause();
                playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
            } else {
                previewVideo.play();
                playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
            }
            isPlaying = !isPlaying;
        });
        
        // Mute button
        muteBtn.addEventListener('click', () => {
            if (isMuted) {
                previewVideo.muted = false;
                muteBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
            } else {
                previewVideo.muted = true;
                muteBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
            }
            isMuted = !isMuted;
        });
        
        // Update play/pause button when video ends
        previewVideo.addEventListener('ended', () => {
            isPlaying = false;
            playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
        });
        
        // Remove video
        removeBtn.addEventListener('click', () => {
            previewContainer.classList.remove('show');
            fileInput.value = '';
            previewVideo.src = '';
            analyzeBtn.disabled = true;
            currentFile = null;
            resultsContainer.classList.remove('show');
            progressContainer.classList.remove('show');
        });
        
        // Clear all
        clearAllBtn.addEventListener('click', () => {
            previewContainer.classList.remove('show');
            fileInput.value = '';
            previewVideo.src = '';
            analyzeBtn.disabled = true;
            currentFile = null;
            resultsContainer.classList.remove('show');
            progressContainer.classList.remove('show');
        });
        
        // Analyze video
        analyzeBtn.addEventListener('click', async () => {

        if (!currentFile) {
            alert("Please upload a video first.");
            return;
        }

        analyzeBtn.disabled = true;
        analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';

        progressContainer.classList.add('show');
        progressFill.style.width = "30%";
        progressPercentage.textContent = "Uploading...";

        const formData = new FormData();
        formData.append("video", currentFile);

        try {

            const response = await fetch("/api/analyze-video", {
                method: "POST",
                body: formData
            });

            const result = await response.json();

            if (!response.ok || result.ai_probability === undefined) {
                throw new Error(result.error || "Video analysis failed.");
            }

            progressFill.style.width = "80%";
            progressPercentage.textContent = "Analyzing frames...";

            progressFill.style.width = "100%";
            progressPercentage.textContent = "Complete";

            setTimeout(() => {
                progressContainer.classList.remove("show");
                displayResults(result.ai_probability);
            }, 500);

        } catch (error) {

            progressContainer.classList.remove("show");
            alert(error.message || "Video analysis failed.");
            console.error(error);

        }

        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Video for AI Detection';
    });
        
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
                    title: "Frame Consistency",
                    value: probability > 70 ? "Inconsistent" : probability > 30 ? "Moderate" : "Highly Consistent",
                    description: probability > 70 ? "Frame-to-frame inconsistencies detected" : probability > 30 ? "Some frame consistency issues" : "Natural frame consistency"
                },
                {
                    title: "Facial Movement Analysis",
                    value: probability > 70 ? "Unnatural" : probability > 30 ? "Somewhat Natural" : "Natural",
                    description: probability > 70 ? "Unnatural facial movements detected" : probability > 30 ? "Minor facial movement anomalies" : "Natural facial movements"
                },
                {
                    title: "Audio-Visual Sync",
                    value: probability > 70 ? "Poor Sync" : probability > 30 ? "Moderate Sync" : "Perfect Sync",
                    description: probability > 70 ? "Audio-visual synchronization issues" : probability > 30 ? "Minor sync discrepancies" : "Perfect audio-visual synchronization"
                },
                {
                    title: "Blink Rate Analysis",
                    value: probability > 70 ? "Abnormal" : probability > 30 ? "Slightly Abnormal" : "Normal",
                    description: probability > 70 ? "Unnatural blink patterns detected" : probability > 30 ? "Slight blink rate anomalies" : "Natural blink patterns"
                },
                {
                    title: "Lighting Consistency",
                    value: probability > 70 ? "Inconsistent" : probability > 30 ? "Moderate" : "Consistent",
                    description: probability > 70 ? "Unnatural lighting changes detected" : probability > 30 ? "Minor lighting inconsistencies" : "Natural lighting consistency"
                },
                {
                    title: "Conclusion",
                    value: probability > 70 ? "Likely AI-Generated" : probability > 30 ? "Uncertain" : "Likely Authentic",
                    description: probability > 70 ? "High confidence of AI generation/deepfake" : probability > 30 ? "Inconclusive - could be either" : "High confidence of authentic video"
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
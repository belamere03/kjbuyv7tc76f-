// ========================================
// WarrantyBaba - Claims Management
// ========================================

let currentStep = 1;
const totalSteps = 4;
let claimFormData = {
    selectedWarranty: null,
    issueType: '',
    issueDescription: '',
    photos: [null, null, null],
    selectedServiceCenter: null
};

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadClaims();
    initializeClaimForm();
});

function loadClaims() {
    const currentUser = getCurrentUser();
    const claims = getClaimsByUser(currentUser.id);
    const warranties = getWarrantiesByUser(currentUser.id);
    const claimsList = document.getElementById('claimsList');

    if (!claimsList) return;

    if (claims.length === 0) {
        claimsList.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">🔧</span>
                <h3>No claims yet</h3>
                <p>Start your first warranty claim to get repairs done</p>
            </div>
        `;
        return;
    }

    claimsList.innerHTML = claims.map(claim => {
        const warranty = warranties.find(w => w.id === claim.warrantyId);
        return `
            <div class="claim-card" data-testid="claim-card-${claim.id}">
                <div class="claim-header">
                    <div>
                        <h3 class="claim-title">${warranty ? warranty.productName : 'Product'}</h3>
                        <p class="claim-id">Claim #${claim.id}</p>
                    </div>
                    <span class="claim-status ${claim.status}">${formatStatus(claim.status)}</span>
                </div>
                <div class="claim-body">
                    <div class="claim-info-row">
                        <span class="claim-info-label">Issue:</span>
                        <span>${claim.issueType}</span>
                    </div>
                    <div class="claim-info-row">
                        <span class="claim-info-label">Service Center:</span>
                        <span>${claim.serviceCenter}</span>
                    </div>
                    <div class="claim-info-row">
                        <span class="claim-info-label">Submitted:</span>
                        <span>${formatDateShort(claim.createdAt)}</span>
                    </div>
                    <div class="claim-info-row">
                        <span class="claim-info-label">Last Updated:</span>
                        <span>${formatDateShort(claim.updatedAt)}</span>
                    </div>
                </div>
                <div class="claim-actions">
                    <button class="btn btn-outline btn-sm" onclick="viewClaimDetails(${claim.id})" data-testid="view-claim-btn-${claim.id}">View Details</button>
                    ${claim.status !== 'completed' ? `
                        <button class="btn btn-primary btn-sm" onclick="updateClaimStatus(${claim.id})" data-testid="update-claim-btn-${claim.id}">Update Status</button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function formatStatus(status) {
    const statusMap = {
        'submitted': 'Submitted',
        'approved': 'Approved',
        'in-repair': 'In Repair',
        'completed': 'Completed'
    };
    return statusMap[status] || status;
}

function viewClaimDetails(claimId) {
    const claim = getClaimById(claimId);
    if (!claim) return;

    const warranty = getWarrantyById(claim.warrantyId);
    
    alert(`Claim Details:\n\nProduct: ${warranty ? warranty.productName : 'N/A'}\nIssue: ${claim.issueType}\nDescription: ${claim.issueDescription}\nService Center: ${claim.serviceCenter}\nStatus: ${formatStatus(claim.status)}\nSubmitted: ${formatDate(claim.createdAt)}\nLast Updated: ${formatDate(claim.updatedAt)}`);
}

function updateClaimStatus(claimId) {
    const claim = getClaimById(claimId);
    if (!claim) return;

    const statusFlow = ['submitted', 'approved', 'in-repair', 'completed'];
    const currentIndex = statusFlow.indexOf(claim.status);
    
    if (currentIndex < statusFlow.length - 1) {
        const newStatus = statusFlow[currentIndex + 1];
        updateClaim(claimId, { status: newStatus });
        showNotification('Success', `Claim status updated to ${formatStatus(newStatus)}`, 'success');
        loadClaims();
    } else {
        showNotification('Info', 'Claim is already completed', 'info');
    }
}

function initializeClaimForm() {
    const newClaimBtn = document.getElementById('newClaimBtn');
    const claimModal = document.getElementById('claimModal');
    const modalOverlay = document.getElementById('modalOverlay');
    const modalClose = document.getElementById('modalClose');
    const claimForm = document.getElementById('claimForm');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    if (!newClaimBtn) return;

    newClaimBtn.addEventListener('click', function() {
        resetClaimForm();
        loadProductsList();
        claimModal.style.display = 'flex';
    });

    if (modalOverlay) {
        modalOverlay.addEventListener('click', closeClaimModal);
    }

    if (modalClose) {
        modalClose.addEventListener('click', closeClaimModal);
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', function() {
            if (currentStep > 1) {
                goToStep(currentStep - 1);
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function() {
            if (validateCurrentStep()) {
                if (currentStep < totalSteps) {
                    goToStep(currentStep + 1);
                }
            }
        });
    }

    if (claimForm) {
        claimForm.addEventListener('submit', handleClaimSubmit);
    }

    // Photo inputs
    for (let i = 1; i <= 3; i++) {
        const photoInput = document.getElementById(`photoInput${i}`);
        if (photoInput) {
            photoInput.addEventListener('change', function(e) {
                handlePhotoUpload(i, e.target.files[0]);
            });
        }
    }
}

function resetClaimForm() {
    currentStep = 1;
    claimFormData = {
        selectedWarranty: null,
        issueType: '',
        issueDescription: '',
        photos: [null, null, null],
        selectedServiceCenter: null
    };
    goToStep(1);
}

function closeClaimModal() {
    const claimModal = document.getElementById('claimModal');
    if (claimModal) {
        claimModal.style.display = 'none';
    }
}

function goToStep(step) {
    currentStep = step;

    // Hide all steps
    for (let i = 1; i <= totalSteps; i++) {
        const stepEl = document.getElementById(`step${i}`);
        if (stepEl) {
            stepEl.style.display = 'none';
        }

        // Update progress indicators
        const progressStep = document.querySelector(`[data-step="${i}"]`);
        if (progressStep) {
            if (i <= currentStep) {
                progressStep.classList.add('active');
            } else {
                progressStep.classList.remove('active');
            }
        }
    }

    // Show current step
    const currentStepEl = document.getElementById(`step${currentStep}`);
    if (currentStepEl) {
        currentStepEl.style.display = 'block';
    }

    // Update buttons
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    if (prevBtn) {
        prevBtn.style.display = currentStep > 1 ? 'inline-flex' : 'none';
    }

    if (nextBtn) {
        nextBtn.style.display = currentStep < totalSteps ? 'inline-flex' : 'none';
    }

    if (submitBtn) {
        submitBtn.style.display = currentStep === totalSteps ? 'inline-flex' : 'none';
    }

    // Load step-specific content
    if (currentStep === 4) {
        loadServiceCentersForClaim();
    }
}

function validateCurrentStep() {
    switch (currentStep) {
        case 1:
            if (!claimFormData.selectedWarranty) {
                showNotification('Error', 'Please select a product', 'error');
                return false;
            }
            return true;
        
        case 2:
            const issueType = document.getElementById('issueType').value;
            const issueDescription = document.getElementById('issueDescription').value;
            
            if (!issueType) {
                showNotification('Error', 'Please select an issue type', 'error');
                return false;
            }
            
            if (!issueDescription.trim()) {
                showNotification('Error', 'Please describe the issue', 'error');
                return false;
            }
            
            claimFormData.issueType = issueType;
            claimFormData.issueDescription = issueDescription;
            return true;
        
        case 3:
            // Photos are optional, but at least one is recommended
            if (!claimFormData.photos.some(photo => photo !== null)) {
                const proceed = confirm('No photos uploaded. Do you want to continue without photos?');
                return proceed;
            }
            return true;
        
        case 4:
            if (!claimFormData.selectedServiceCenter) {
                showNotification('Error', 'Please select a service center', 'error');
                return false;
            }
            return true;
        
        default:
            return true;
    }
}

function loadProductsList() {
    const currentUser = getCurrentUser();
    const warranties = getWarrantiesByUser(currentUser.id).filter(w => w.status === 'active');
    const productsList = document.getElementById('productsList');

    if (!productsList) return;

    if (warranties.length === 0) {
        productsList.innerHTML = `
            <div class="empty-state">
                <p>No active warranties found. Please add a warranty first.</p>
                <a href="scan.html" class="btn btn-primary">Add Warranty</a>
            </div>
        `;
        return;
    }

    productsList.innerHTML = warranties.map(warranty => `
        <div class="product-select-item ${claimFormData.selectedWarranty === warranty.id ? 'selected' : ''}" 
             onclick="selectProduct(${warranty.id})"
             data-testid="product-select-${warranty.id}">
            <div class="product-select-name">${warranty.productName}</div>
            <div class="product-select-category">${getCategoryIcon(warranty.category)} ${warranty.category}</div>
        </div>
    `).join('');
}

function selectProduct(warrantyId) {
    claimFormData.selectedWarranty = warrantyId;
    loadProductsList();
}

function handlePhotoUpload(index, file) {
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
        showNotification('Error', validation.error, 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        claimFormData.photos[index - 1] = e.target.result;
        
        // Update preview
        const uploadContent = document.getElementById(`uploadContent${index}`);
        const preview = document.getElementById(`preview${index}`);
        const previewImg = document.getElementById(`previewImg${index}`);
        
        if (uploadContent && preview && previewImg) {
            previewImg.src = e.target.result;
            uploadContent.style.display = 'none';
            preview.style.display = 'flex';
        }
    };
    reader.readAsDataURL(file);
}

function removePhoto(index) {
    claimFormData.photos[index - 1] = null;
    document.getElementById(`photoInput${index}`).value = '';
    
    const uploadContent = document.getElementById(`uploadContent${index}`);
    const preview = document.getElementById(`preview${index}`);
    
    if (uploadContent && preview) {
        uploadContent.style.display = 'flex';
        preview.style.display = 'none';
    }
}

function loadServiceCentersForClaim() {
    const serviceCenters = [
        { id: 1, name: 'Samsung Authorized Service Center', address: '123, MG Road, Bangalore' },
        { id: 2, name: 'LG Electronics Service', address: '456, Brigade Road, Bangalore' },
        { id: 3, name: 'Apple Premium Service Provider', address: '789, Koramangala, Bangalore' },
        { id: 4, name: 'Bosch Automotive Service', address: '321, Whitefield, Bangalore' },
        { id: 5, name: 'Whirlpool Care Center', address: '654, Indiranagar, Bangalore' },
    ];

    const serviceCentersList = document.getElementById('serviceCentersList');
    if (!serviceCentersList) return;

    serviceCentersList.innerHTML = serviceCenters.map(center => `
        <div class="service-center-select-item ${claimFormData.selectedServiceCenter === center.name ? 'selected' : ''}" 
             onclick="selectServiceCenter('${center.name}', '${center.address}')"
             data-testid="service-center-select-${center.id}">
            <h4>${center.name}</h4>
            <p style="color: #64748b; margin-top: 4px;">📍 ${center.address}</p>
        </div>
    `).join('');
}

function selectServiceCenter(name, address) {
    claimFormData.selectedServiceCenter = name;
    loadServiceCentersForClaim();
}

function handleClaimSubmit(e) {
    e.preventDefault();

    if (!validateCurrentStep()) {
        return;
    }

    const currentUser = getCurrentUser();
    const claimData = {
        userId: currentUser.id,
        warrantyId: claimFormData.selectedWarranty,
        issueType: claimFormData.issueType,
        issueDescription: claimFormData.issueDescription,
        photos: claimFormData.photos.filter(p => p !== null),
        serviceCenter: claimFormData.selectedServiceCenter,
        status: 'submitted'
    };

    addClaim(claimData);
    showNotification('Success', 'Claim submitted successfully!', 'success');
    
    closeClaimModal();
    loadClaims();
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createClaim, uploadClaimsExcel, uploadClaimImage } from '../api';
import { getAllMakes, getModelsByMake } from '../data/vehicleMaster';
import Layout from './Layout';
import './NewClaim.css';

function NewClaim() {
  const [formData, setFormData] = useState({
    policy_number: '',
    insured_name: '',
    vehicle_make: '',
    vehicle_model: '',
    vehicle_year: '',
    vehicle_plate: '',
    accident_date: '',
    claim_amount: '',
    garage_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [excelFile, setExcelFile] = useState(null);
  const [uploadResults, setUploadResults] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [createdClaim, setCreatedClaim] = useState(null);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [images, setImages] = useState([]);
  const [imageUploading, setImageUploading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;

    // If vehicle make changes, update available models
    if (name === 'vehicle_make') {
      setAvailableModels(getModelsByMake(value));
      setFormData(prev => ({
        ...prev,
        vehicle_make: value,
        vehicle_model: '' // Reset model when make changes
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validate accident date
    if (formData.accident_date) {
      const accidentDate = new Date(formData.accident_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (accidentDate > today) {
        setError('Accident date cannot be in the future');
        return;
      }

      const twoYearsAgo = new Date();
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
      if (accidentDate < twoYearsAgo) {
        setError('Accident date cannot be more than 2 years old');
        return;
      }
    }

    // Validate claim amount
    if (formData.claim_amount) {
      const amount = parseFloat(formData.claim_amount);
      if (amount > 50000) {
        setError('Claim amount cannot exceed OMR 50,000');
        return;
      }
      if (amount < 0) {
        setError('Claim amount must be positive');
        return;
      }
    }

    setLoading(true);

    try {
      const response = await createClaim(formData);
      setSuccess(`Claim ${response.claim.claim_number} created successfully!`);
      setCreatedClaim(response.claim);
      setShowImageUpload(true);

      // Reset form
      setFormData({
        policy_number: '',
        insured_name: '',
        vehicle_make: '',
        vehicle_model: '',
        vehicle_year: '',
        vehicle_plate: '',
        accident_date: '',
        claim_amount: '',
        garage_id: ''
      });
      setAvailableModels([]);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create claim');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    setExcelFile(e.target.files[0]);
    setUploadResults(null);
  };

  const handleExcelUpload = async () => {
    if (!excelFile) {
      setError('Please select an Excel file');
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);
    setUploadResults(null);

    try {
      const response = await uploadClaimsExcel(excelFile);
      setUploadResults(response);
      setSuccess(`Upload completed: ${response.success} claims created`);
      setExcelFile(null);

      // Reset file input
      document.getElementById('excel-upload').value = '';
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload Excel file');
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      'policy_number',
      'insured_name',
      'vehicle_make',
      'vehicle_model',
      'vehicle_year',
      'vehicle_plate',
      'accident_date',
      'claim_amount',
      'garage_id'
    ];

    const sampleData = [
      'POL-001',
      'John Doe',
      'Toyota',
      'Camry',
      '2020',
      'ABC-123',
      '2025-01-15',
      '5000',
      '10'
    ];

    const csvContent = [
      headers.join(','),
      sampleData.join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'claims_template.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const handleBack = () => {
    navigate('/claims');
  };

  const handleAddImage = () => {
    setImages([...images, { file: null, event_type: 'initial', image_name: '', preview: null }]);
  };

  const handleImageChange = (index, field, value) => {
    const newImages = [...images];
    if (field === 'file') {
      newImages[index].file = value;
      // Create preview
      if (value) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const updatedImages = [...images];
          updatedImages[index].preview = reader.result;
          setImages(updatedImages);
        };
        reader.readAsDataURL(value);
      }
    } else {
      newImages[index][field] = value;
    }
    setImages(newImages);
  };

  const handleRemoveImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleUploadImages = async () => {
    if (images.length === 0) {
      navigate('/claims');
      return;
    }

    setImageUploading(true);
    const userId = localStorage.getItem('userId');

    try {
      for (const img of images) {
        if (img.file) {
          await uploadClaimImage(
            createdClaim.claim_id,
            img.file,
            img.event_type,
            img.image_name || img.file.name,
            '',
            userId
          );
        }
      }
      alert('All images uploaded successfully!');
      navigate('/claims');
    } catch (err) {
      console.error('Error uploading images:', err);
      alert('Some images failed to upload. Please try again.');
    } finally {
      setImageUploading(false);
    }
  };

  const handleSkipImages = () => {
    navigate('/claims');
  };

  return (
    <Layout>
      <div className="new-claim-container">
      <header className="new-claim-header">
        <div className="header-content">
          <button onClick={handleBack} className="back-button">← Back</button>
          <h1>Create New Claim</h1>
        </div>
      </header>

      <main className="new-claim-main">
        {/* Manual Form Entry */}
        <div className="form-section">
          <h2>Manual Entry</h2>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          <form onSubmit={handleSubmit} className="claim-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="policy_number">Policy Number</label>
                <input
                  type="text"
                  id="policy_number"
                  name="policy_number"
                  value={formData.policy_number}
                  onChange={handleChange}
                  placeholder="Enter policy number"
                />
              </div>

              <div className="form-group">
                <label htmlFor="insured_name">Insured Name *</label>
                <input
                  type="text"
                  id="insured_name"
                  name="insured_name"
                  value={formData.insured_name}
                  onChange={handleChange}
                  placeholder="Enter insured name"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="vehicle_make">Vehicle Make *</label>
                <select
                  id="vehicle_make"
                  name="vehicle_make"
                  value={formData.vehicle_make}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Make</option>
                  {getAllMakes().map(make => (
                    <option key={make} value={make}>{make}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="vehicle_model">Vehicle Model *</label>
                <select
                  id="vehicle_model"
                  name="vehicle_model"
                  value={formData.vehicle_model}
                  onChange={handleChange}
                  required
                  disabled={!formData.vehicle_make}
                >
                  <option value="">Select Model</option>
                  {availableModels.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="vehicle_year">Vehicle Year</label>
                <input
                  type="number"
                  id="vehicle_year"
                  name="vehicle_year"
                  value={formData.vehicle_year}
                  onChange={handleChange}
                  placeholder="e.g., 2020"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                />
              </div>

              <div className="form-group">
                <label htmlFor="vehicle_plate">Vehicle Plate</label>
                <input
                  type="text"
                  id="vehicle_plate"
                  name="vehicle_plate"
                  value={formData.vehicle_plate}
                  onChange={handleChange}
                  placeholder="Enter plate number"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="accident_date">Accident Date</label>
                <input
                  type="date"
                  id="accident_date"
                  name="accident_date"
                  value={formData.accident_date}
                  onChange={handleChange}
                  max={new Date().toISOString().split('T')[0]}
                />
                <small className="field-hint">Date cannot be in the future or older than 2 years</small>
              </div>

              <div className="form-group">
                <label htmlFor="claim_amount">Claim Amount (OMR)</label>
                <input
                  type="number"
                  id="claim_amount"
                  name="claim_amount"
                  value={formData.claim_amount}
                  onChange={handleChange}
                  placeholder="Enter amount in OMR"
                  min="0"
                  max="50000"
                  step="0.001"
                />
                <small className="field-hint">Maximum: OMR 50,000</small>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="garage_id">Garage ID</label>
                <input
                  type="number"
                  id="garage_id"
                  name="garage_id"
                  value={formData.garage_id}
                  onChange={handleChange}
                  placeholder="Enter garage ID"
                />
              </div>
            </div>

            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? 'Creating...' : 'Create Claim'}
            </button>
          </form>
        </div>

        {/* Excel Upload Section */}
        {!showImageUpload && (
          <div className="upload-section">
            <h2>Bulk Upload from Excel</h2>

            <div className="upload-instructions">
              <p>Upload multiple claims from an Excel file (.xlsx or .xls)</p>
              <button onClick={downloadTemplate} className="template-button">
                Download Template
              </button>
            </div>

            <div className="upload-area">
              <input
                type="file"
                id="excel-upload"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                disabled={loading}
              />
              <label htmlFor="excel-upload" className="file-label">
                {excelFile ? excelFile.name : 'Choose Excel File'}
              </label>
              <button
                onClick={handleExcelUpload}
                className="upload-button"
                disabled={!excelFile || loading}
              >
                {loading ? 'Uploading...' : 'Upload Claims'}
              </button>
            </div>

            {uploadResults && (
              <div className="upload-results">
                <h3>Upload Results</h3>
                <div className="results-summary">
                  <div className="result-item">
                    <span className="label">Total Records:</span>
                    <span className="value">{uploadResults.total}</span>
                  </div>
                  <div className="result-item success-item">
                    <span className="label">Successful:</span>
                    <span className="value">{uploadResults.success}</span>
                  </div>
                  <div className="result-item failed-item">
                    <span className="label">Failed:</span>
                    <span className="value">{uploadResults.failed}</span>
                  </div>
                </div>

                {uploadResults.errors && uploadResults.errors.length > 0 && (
                  <div className="errors-list">
                    <h4>Errors:</h4>
                    {uploadResults.errors.map((err, idx) => (
                      <div key={idx} className="error-item">
                        Row {err.row}: {err.error}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Image Upload Section */}
        {showImageUpload && createdClaim && (
          <div className="image-upload-section">
            <div className="claim-created-message">
              <h2>Claim Created Successfully!</h2>
              <p>Claim Number: <strong>{createdClaim.claim_number}</strong></p>
              <p>Now you can upload images of the damage</p>
            </div>

            <div className="images-form">
              {images.map((img, index) => (
                <div key={index} className="image-input-row">
                  <div className="image-input-group">
                    <label>Image File *</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageChange(index, 'file', e.target.files[0])}
                    />
                  </div>

                  <div className="image-input-group">
                    <label>Event Type *</label>
                    <select
                      value={img.event_type}
                      onChange={(e) => handleImageChange(index, 'event_type', e.target.value)}
                    >
                      <option value="initial">Initial</option>
                      <option value="follow-up">Follow-up</option>
                      <option value="final">Final</option>
                    </select>
                  </div>

                  <div className="image-input-group">
                    <label>Image Name (Optional)</label>
                    <input
                      type="text"
                      value={img.image_name}
                      onChange={(e) => handleImageChange(index, 'image_name', e.target.value)}
                      placeholder="Enter custom name"
                    />
                  </div>

                  {img.preview && (
                    <div className="image-preview">
                      <img src={img.preview} alt="Preview" />
                    </div>
                  )}

                  <button
                    type="button"
                    className="remove-image-button"
                    onClick={() => handleRemoveImage(index)}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <div className="image-actions">
                <button
                  type="button"
                  className="add-image-button"
                  onClick={handleAddImage}
                >
                  + Add Image
                </button>

                <div className="upload-actions">
                  <button
                    type="button"
                    className="skip-button"
                    onClick={handleSkipImages}
                    disabled={imageUploading}
                  >
                    Skip for Now
                  </button>
                  <button
                    type="button"
                    className="upload-images-button"
                    onClick={handleUploadImages}
                    disabled={imageUploading || images.length === 0}
                  >
                    {imageUploading ? 'Uploading...' : 'Upload Images'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
    </Layout>
  );
}

export default NewClaim;

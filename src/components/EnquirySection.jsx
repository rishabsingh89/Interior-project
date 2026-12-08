import { useState, useEffect } from 'react';

export default function EnquirySection({ selectedPackage, enquiryPrefill, onClearPackage }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    budget: enquiryPrefill?.budget || '',
    timeline: 'As soon as possible',
    kind: enquiryPrefill?.kind || '',
    city: enquiryPrefill?.city || '',
    service: enquiryPrefill?.service || selectedPackage || '',
    brief: enquiryPrefill?.brief || '',
    source: '',
  });
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    if (enquiryPrefill) {
      setSubmitted(null);
      setForm((prev) => ({
        ...prev,
        budget: enquiryPrefill.budget || prev.budget,
        kind: enquiryPrefill.kind || prev.kind,
        city: enquiryPrefill.city || prev.city,
        service: enquiryPrefill.service || prev.service,
        brief: enquiryPrefill.brief || prev.brief,
      }));
    } else if (selectedPackage) {
      setSubmitted(null);
      setForm((prev) => ({ ...prev, service: selectedPackage }));
    }
  }, [selectedPackage, enquiryPrefill]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const message =
      `Hello Efive Studio,%0A%0A` +
      `Name: ${encodeURIComponent(form.name)}%0A` +
      `Phone: +91 ${encodeURIComponent(form.phone)}%0A` +
      `Email: ${encodeURIComponent(form.email)}%0A` +
      `Estimated Budget: ${encodeURIComponent(form.budget)}%0A` +
      `Start Timeline: ${encodeURIComponent(form.timeline)}%0A` +
      `Project Type: ${encodeURIComponent(form.kind)}%0A` +
      `Site Location & Area: ${encodeURIComponent(form.city)}%0A` +
      `Service / Package: ${encodeURIComponent(form.service)}%0A` +
      `Vision / Brief: ${encodeURIComponent(form.brief)}%0A` +
      `Heard About Us: ${encodeURIComponent(form.source)}`;

    setSubmitted({
      name: form.name,
      service: form.service || 'General Enquiry',
      budget: form.budget,
      waHref: `https://wa.me/918690020072?text=${message}`,
      mailHref: `mailto:abhimanyu@efivestudio.in?subject=${encodeURIComponent('Project Enquiry — ' + (form.service || 'Efive Studio'))}&body=${message}`,
    });
  };

  const handleReset = () => {
    setSubmitted(null);
    onClearPackage();
    setForm({
      name: '',
      email: '',
      phone: '',
      budget: '',
      timeline: 'As soon as possible',
      kind: '',
      city: '',
      service: '',
      brief: '',
      source: '',
    });
  };

  return (
    <section id="contact" className="section-pad">
      <div className="container">
        <div className="enquiry-header">
          <p className="section-label">Start a Conversation</p>
          <h2 className="enquiry-title">Submit Your <em>Enquiry</em> Today!</h2>
          <p className="enquiry-sub">
            Because asking the right questions helps us avoid guessing — who doesn&apos;t love clarity?
          </p>
        </div>

        <div className="enquiry-layout">
          <div className="contact-info enquiry-sidebar">
            <h3 className="enquiry-side-title">Direct Studio Desk</h3>
            <p className="body-text">
              Share your site location, approximate budget, and vision. Our lead architect reviews every brief personally
              and responds within 1 business day.
            </p>

            <div className="contact-details">
              <div className="contact-item">
                <i className="fa fa-map-marker-alt" />
                <div>
                  <strong>Studio Locations</strong>
                  <div className="studio-location-pills" aria-label="Service Locations">
                    <span>Gurgaon</span>
                    <span>Noida</span>
                    <span>Greater Noida</span>
                  </div>
                  <span className="studio-location-sub">Delhi NCR · Architecture, Vastu &amp; Interior Practice</span>
                </div>
              </div>
              <div className="contact-item">
                <i className="fa fa-phone-alt" />
                <div>
                  <strong>Direct Phone &amp; WhatsApp</strong>
                  <a href="tel:+918690020072">+91 86900 20072</a>
                </div>
              </div>
              <div className="contact-item">
                <i className="fa fa-envelope" />
                <div>
                  <strong>Studio Email</strong>
                  <a href="mailto:abhimanyu@efivestudio.in">abhimanyu@efivestudio.in</a>
                </div>
              </div>
            </div>

            <div className="social-links">
              <a href="https://wa.me/918690020072" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><i className="fab fa-whatsapp" /></a>
              <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><i className="fab fa-instagram" /></a>
              <a href="https://www.linkedin.com/in/ar-abhimanyu-285158210/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><i className="fab fa-linkedin-in" /></a>
              <a href="https://in.pinterest.com/efivestudio/?invite_code=49bb4bcb8eb74eecb246afd16930ca49&sender=263108940639852876" target="_blank" rel="noopener noreferrer" aria-label="Pinterest"><i className="fab fa-pinterest-p" /></a>
            </div>
          </div>

          <div className="enquiry-card">
            {!submitted ? (
              <form className="contact-form" onSubmit={handleSubmit}>
                {(selectedPackage || enquiryPrefill) && (
                  <div className="selected-plan-banner">
                    <span>Selected: <strong>{enquiryPrefill?.bannerLabel || selectedPackage}</strong></span>
                    <button
                      type="button"
                      aria-label="Clear selection"
                      onClick={() => {
                        onClearPackage();
                        setForm((p) => ({ ...p, service: '', budget: '', kind: '', city: '', brief: '' }));
                      }}
                    >
                      &times;
                    </button>
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="clientName">Name *</label>
                    <input id="clientName" type="text" placeholder="Your full name" value={form.name} onChange={handleChange('name')} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="clientEmail">Email *</label>
                    <input id="clientEmail" type="email" placeholder="you@company.com" value={form.email} onChange={handleChange('email')} required />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="clientPhone">Phone Number *</label>
                  <div className="phone-input-group">
                    <span className="phone-prefix">IN +91</span>
                    <input id="clientPhone" type="tel" placeholder="Enter your phone number" value={form.phone} onChange={handleChange('phone')} required />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="projectBudget">What is your estimated total project budget (Design + Execution)? *</label>
                  <select id="projectBudget" value={form.budget} onChange={handleChange('budget')} required>
                    <option value="">Select your budget range</option>
                    <option>Under ₹5 Lakhs (Design / Vastu Consultation)</option>
                    <option>₹5 Lakhs – ₹15 Lakhs</option>
                    <option>₹15 Lakhs – ₹35 Lakhs</option>
                    <option>₹35 Lakhs – ₹75 Lakhs</option>
                    <option>₹75 Lakhs – ₹1.5 Crore</option>
                    <option>₹1.5 Crore+</option>
                  </select>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="startTimeline">When do you plan to start the project? *</label>
                    <select id="startTimeline" value={form.timeline} onChange={handleChange('timeline')} required>
                      <option value="As soon as possible">As soon as possible</option>
                      <option value="Within 1–3 months">Within 1–3 months</option>
                      <option value="Within 3–6 months">Within 3–6 months</option>
                      <option value="Just exploring">Just exploring</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="projectKind">What kind of project are you looking to build? *</label>
                    <input id="projectKind" type="text" placeholder="Villa / Farmhouse / Resort / Apartment / Office" value={form.kind} onChange={handleChange('kind')} required />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="clientCity">Where will the project site be situated? *</label>
                    <input id="clientCity" type="text" placeholder="Enter city / plot location & approx. sq ft" value={form.city} onChange={handleChange('city')} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="projectType">What specific service do you need from Efive Studio? *</label>
                    <select id="projectType" value={form.service} onChange={handleChange('service')} required>
                      <option value="">Select the service you need</option>
                      <option>Foundational (₹850/sq ft — Design &amp; Drawings)</option>
                      <option>Prestige (₹1,450/sq ft — Design, 3D &amp; Supervision)</option>
                      <option>Elite (₹2,200/sq ft — Complete Turnkey)</option>
                      <option>Construction Cost Consultation</option>
                      <option>Vastu Consultation &amp; Audit</option>
                      <option>Architecture Design (Custom Quote)</option>
                      <option>Commercial Workplace Design &amp; Build</option>
                      <option>Resort / Hospitality Planning</option>
                      <option>3D Visualization Only</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="projectBrief">What do you want us to know about your project or vision? *</label>
                  <textarea id="projectBrief" placeholder="Share a brief about your project, floor plan status, and key priorities." rows="4" value={form.brief} onChange={handleChange('brief')} required />
                </div>

                <div className="form-group">
                  <label htmlFor="referralSource">How did you know about us? *</label>
                  <select id="referralSource" value={form.source} onChange={handleChange('source')} required>
                    <option value="">Select how you heard about us</option>
                    <option>Google Search</option>
                    <option>Instagram / Pinterest</option>
                    <option>LinkedIn</option>
                    <option>Client / Architect Referral</option>
                    <option>Other</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-dark btn-full btn-pill-submit">Submit Enquiry</button>
                <p className="form-note">Direct studio response within 1 business day. Your details are kept confidential.</p>
              </form>
            ) : (
              <div className="form-success">
                <div className="success-icon"><i className="fa fa-check-circle" /></div>
                <h3>Enquiry Ready to Send</h3>
                <p>
                  Thank you, {submitted.name}. Your enquiry for &ldquo;{submitted.service}&rdquo; ({submitted.budget}) is ready —
                  send it directly via WhatsApp or Email below:
                </p>
                <div className="success-actions">
                  <a href={submitted.waHref} target="_blank" rel="noopener noreferrer" className="btn btn-dark btn-sm">
                    <i className="fab fa-whatsapp" /> Send on WhatsApp
                  </a>
                  <a href={submitted.mailHref} className="btn btn-outline-dark btn-sm">
                    <i className="fa fa-envelope" /> Send via Email
                  </a>
                </div>
                <button type="button" className="form-reset-link" onClick={handleReset}>
                  Submit another enquiry
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';
import React from 'react';
import styles from './GuestPricing.module.css';

/**
 * GuestPricing component displaying package limits and pricing.
 * @param {object} props
 * @param {object} props.articleQuota - The quota object containing { allowed, used } for each type
 */
export default function GuestPricing({ articleQuota }) {
    
    // --- Limits Logic (Updated for Real-Time Data) ---
    // Calculates remaining posts: Allowed - Used
    const getRemaining = (type) => {
        if (!articleQuota || !articleQuota[type]) return 0;
        const { allowed, used } = articleQuota[type];
        return Math.max(0, (allowed || 0) - (used || 0));
    };

    const finalLimits = {
        news: getRemaining('news'),
        articles: getRemaining('articles'),
        gadget: getRemaining('gadget'), // Note: API uses 'gadget', check consistency with 'gadgets' if needed
    };
    // --- END Limits Logic ---

    // --- PACKAGE DATA ---
    const packages = [
        { 
            name: 'Update Package', 
            price: 5, 
            features: [
                '7 Posts Total', 
                '3 General Articles', 
                '2 News Posts', 
                '2 Gadget Posts'
            ], 
            key: 'update' 
        },
    ];

    const contactEmail = 'accounts@devicedecode.com';

    // Helper to render limit item
    const LimitItem = ({ label, count }) => (
        <li className={styles.limitItem}>
            <span className={styles.limitLabel}>{label} Posts Remaining:</span>
            <span className={`${styles.limitCount} ${count > 0 ? styles.limitOk : styles.limitZero}`}>{count}</span>
        </li>
    );

    // Helper to render feature list
    const FeatureList = ({ features }) => (
        <ul className={styles.featureList}>
            {features.map((feature, index) => (
                <li key={index} className={styles.featureItem}>
                    <svg fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 13.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    <span>{feature}</span>
                </li>
            ))}
             <li className={styles.featureNote}>
                 <svg fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                 <span>Normal Post SEO & Review Included.</span>
             </li>
        </ul>
    );

    // --- NEW CONTACT BUTTON AND EMAIL DISPLAY COMPONENT ---
    const ContactSection = ({ subject, text, variant = 'solid' }) => (
        <div className={styles.contactSection}>
             <span className={styles.contactLabel}>Email for Purchase:</span>
             <code className={styles.contactEmail}>{contactEmail}</code>
            <a 
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(subject)}`}
                className={`${styles.contactButton} ${variant === 'outline' ? styles.contactButtonOutline : ''}`}
            >
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8m-1 12H4a2 2 0 01-2-2V6a2 2 0 012-2h16a2 2 0 012 2v12a2 2 0 01-2 2z" /></svg>
                {text}
            </a>
        </div>
    );
    // --------------------------------------------------------

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Professional Posting Rates</h1>
            <p className={styles.subtitle}>Choose a package for the best value or purchase content types separately as needed.</p>

            {/* Main Pricing Grid */}
            <div className={styles.grid}>
                
                {/* Limits Card (Quota) */}
                <div className={`${styles.card} ${styles.limitsCard}`}>
                    <div className={styles.cardHeader}>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        <h2 className={styles.cardTitle}>Your Remaining Guest Limits</h2>
                    </div>
                    <ul className={styles.limitList}>
                        <LimitItem label="News" count={finalLimits.news} />
                        <LimitItem label="Articles" count={finalLimits.articles} />
                        <LimitItem label="Gadget" count={finalLimits.gadget} />
                    </ul>
                    <p className={styles.limitNote}>These posts are available under your current guest status.</p>
                </div>

                {/* Package Card - Update Package ($5) */}
                {packages.map((pkg) => (
                    <div key={pkg.key} className={`${styles.card} ${styles.packageCard}`} style={{ position: 'relative' }}>
                        {pkg.key === 'update' && (
                            <div className={styles.packageBadge}>
                                BEST VALUE
                            </div>
                        )}
                        <div>
                            <h2 className={styles.packageTitle}>{pkg.name}</h2>
                            <p className={styles.price}>${pkg.price} <span className={styles.priceNote}>/ one-time</span></p>
                            <FeatureList features={pkg.features} />
                        </div>
                        <ContactSection 
                            subject={`Purchase Inquiry: ${pkg.name} Package`}
                            text="Email to Purchase Package"
                        />
                    </div>
                ))}
                
                {/* Itemized Purchase Card (Separate Articles) */}
                 <div className={`${styles.card} ${styles.itemizedCard}`}>
                     <div>
                         <h2 className={styles.packageTitle}>Separate Post Purchase</h2>
                         <p className={styles.subtitle} style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>Buy individual posts to supplement your quota.</p>
                         <ul className={styles.itemList}>
                             <li className={styles.itemRow}>
                                 <span>General Article Post:</span>
                                 <span className={styles.itemPrice}>$2.00</span>
                             </li>
                             <li className={styles.itemRow}>
                                 <span>News Article Post:</span>
                                 <span className={styles.itemPrice}>$2.00</span>
                             </li>
                             <li className={styles.itemRow}>
                                 <span>Gadget Post:</span>
                                 <span className={styles.itemPrice}>$1.00</span>
                             </li>
                         </ul>
                         <p className={styles.mutedNote}>Minimum purchase quantities may apply.</p>
                     </div>
                     <ContactSection 
                        subject="Purchase Inquiry: Separate Posts"
                        text="Email for Itemized Purchase"
                        variant="outline"
                     />
                 </div>

            </div>

            {/* Ultimate/Custom Section */}
            <div className={styles.customSection}>
                <h3 className={styles.customTitle}>Ultimate or Custom Subscription?</h3>
                <p className={styles.customText}>For ultimate posting access, bulk, or customized monthly subscriptions, please contact our accounts team directly for a tailored rate.</p>
                
                <code className={styles.contactEmail}>{contactEmail}</code>

                <a 
                    href={`mailto:${contactEmail}?subject=Ultimate%20Subscription%20Package%20Inquiry`}
                    className={styles.customButton}
                >
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8m-1 12H4a2 2 0 01-2-2V6a2 2 0 012-2h16a2 2 0 012 2v12a2 2 0 01-2 2z" /></svg>
                    Email Accounts Team
                </a>
            </div>
        </div>
    );
}
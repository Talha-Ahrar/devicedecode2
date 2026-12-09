// app/privacy-policy/page.js
import Link from 'next/link';
import { Shield, Mail, Lock, Eye } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy - Device Decode | Data Protection & Privacy',
  description: 'Privacy Policy for Device Decode. Learn how we collect, use, protect, and manage your personal data in compliance with GDPR, CCPA, and international privacy laws.',
  keywords: 'privacy policy, data protection, GDPR, CCPA, privacy compliance, user data, cookies policy, privacy statement, personal information protection',
  robots: 'index, follow',
  openGraph: {
    title: 'Privacy Policy - Device Decode',
    description: 'Learn about our privacy practices and data protection policies.',
    url: 'https://www.devicedecode.com/privacy-policy',
    siteName: 'Device Decode',
    type: 'website',
    images: [
      {
        url: 'https://www.devicedecode.com/og-privacy.png',
        width: 1200,
        height: 630,
        alt: 'Device Decode Privacy Policy',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy - Device Decode',
    description: 'Our privacy practices and data protection policies.',
    images: ['https://www.devicedecode.com/twitter-privacy.png'],
  },
  alternates: {
    canonical: 'https://www.devicedecode.com/privacy-policy',
  },
};

// Structured data for Privacy Policy
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Privacy Policy",
  "description": "Device Decode Privacy Policy - Data Protection and Privacy Compliance",
  "url": "https://www.devicedecode.com/privacy-policy",
  "isPartOf": {
    "@type": "WebSite",
    "name": "Device Decode",
    "url": "https://www.devicedecode.com"
  },
  "datePublished": "2024-01-01",
  "dateModified": "2025-02-28",
  "inLanguage": "en-US",
  "publisher": {
    "@type": "Organization",
    "name": "Device Decode",
    "url": "https://www.devicedecode.com",
    "logo": {
      "@type": "ImageObject",
      "url": "https://www.devicedecode.com/logo.png"
    }
  }
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="mb-8">
            <Link 
              href="/" 
              className="inline-flex items-center text-blue-600 hover:text-blue-800 transition-colors"
            >
              ← Back to Home
            </Link>
          </nav>
          
          {/* Main Content */}
          <article className="bg-white rounded-lg shadow-lg p-8 md:p-12">
            <header>
              <h1 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                Privacy Policy
              </h1>
              <p className="text-gray-600 mb-8 font-medium">
                <time dateTime="2025-02-28">Last Updated: February 28, 2025</time>
              </p>
            </header>
            
            <div className="prose prose-lg max-w-none text-gray-700">
              {/* Introduction */}
              <section className="mb-8">
                <p className="leading-relaxed mb-4">
                  Device Decode (&quot;we,&quot; &quot;our,&quot; &quot;us,&quot; or &quot;Company&quot;) is committed to protecting your privacy and ensuring you have a positive experience on our website. This Privacy Policy explains our online information practices and the choices you can make about how your information is collected and used by Device Decode (the &quot;Service&quot;), located at www.devicedecode.com.
                </p>
                <p className="leading-relaxed mb-4">
                  Please read this Privacy Policy carefully. By accessing or using Device Decode, you acknowledge that you have read, understood, and agree to be bound by all the terms of this Privacy Policy. If you do not agree with our policies and practices, you have the right to choose not to use our Service. For residents of the European Union, California, and other jurisdictions with specific privacy laws, special provisions apply as detailed below.
                </p>
              </section>

              {/* Section 1: Information We Collect */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  1. Information We Collect
                </h2>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  1.1 Information You Provide Directly
                </h3>
                <p className="mb-4 leading-relaxed">
                  We collect information you provide directly to us, including:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Contact Form Information:</strong> When you submit our contact form, we collect your name, email address, subject, and message. This information is used solely to respond to your inquiry.</li>
                  <li><strong>Comments & Reviews:</strong> When you post comments, reviews, or user-generated content on our site, we collect that information along with your username or email.</li>
                  <li><strong>Newsletter Subscription:</strong> If you subscribe to our newsletter, we collect your email address to send you updates and notifications about new reviews, specifications, and content.</li>
                  <li><strong>User Accounts:</strong> If you create an account with us, we collect account credentials, profile information, and preferences.</li>
                  <li><strong>Feedback & Support:</strong> We may collect feedback, bug reports, or support requests you submit to us.</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  1.2 Information Collected Automatically
                </h3>
                <p className="mb-4 leading-relaxed">
                  Like most websites, we automatically collect certain information about your device and your use of our Service:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Log Data:</strong> Device Decode no longer stores visitor IP addresses or individual page-visit histories in its website analytics database. Our hosting and security providers may process connection data, such as IP address and browser information, to deliver and protect the Service under their own privacy policies.</li>
                  <li><strong>Device Information:</strong> We collect information about the device you use to access our Service, including device type, operating system, unique device identifiers, and mobile network information.</li>
                  <li><strong>Usage Information:</strong> We maintain aggregate view totals for content, without linking those totals to individual visitors. We do not store per-visitor page histories or time spent on individual pages in our website analytics database.</li>
                  <li><strong>Location Data:</strong> We may use the country information provided with a request to personalize region-specific content. Device Decode does not store that country information as an individual visitor analytics record.</li>
                  <li><strong>Cookies & Similar Technologies:</strong> We use cookies, web beacons, pixels, and similar tracking technologies to enhance your experience and understand how you interact with our Service.</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  1.3 Information from Third Parties
                </h3>
                <p className="mb-4 leading-relaxed">
                  We may receive information about you from third-party sources:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Analytics Services:</strong> Google Analytics and other analytics providers share aggregated data about how visitors use our site.</li>
                  <li><strong>Social Media:</strong> If you interact with us on social media platforms, we may collect publicly available information from those interactions.</li>
                  <li><strong>Advertising Partners:</strong> Our advertising partners may share information to help us understand user interests and behavior.</li>
                </ul>
              </section>

              {/* Section 2: How We Use Your Information */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  2. How We Use Your Information
                </h2>

                <p className="mb-4 leading-relaxed">
                  We use the information we collect for various purposes:
                </p>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  2.1 Service Provision & Improvement
                </h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Providing and improving our Service, features, and functionality</li>
                  <li>Personalizing your experience and delivering content relevant to your interests</li>
                  <li>Processing your requests, inquiries, and support tickets</li>
                  <li>Conducting analytics and understanding how users interact with our platform</li>
                  <li>Debugging and troubleshooting technical issues</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  2.2 Communication
                </h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Responding to your inquiries and providing customer support</li>
                  <li>Sending newsletter updates and promotional content (with your consent)</li>
                  <li>Notifying you about updates to our policies or Service</li>
                  <li>Communicating about your account or transactions</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  2.3 Marketing & Advertising
                </h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Displaying targeted advertisements based on your interests (with your consent)</li>
                  <li>Conducting surveys and market research</li>
                  <li>Promoting our Service through various channels</li>
                  <li>Creating aggregated, de-identified data for marketing purposes</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  2.4 Legal & Security
                </h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Complying with legal obligations and court orders</li>
                  <li>Detecting, preventing, and addressing fraud and security issues</li>
                  <li>Protecting the rights, property, and safety of Device Decode, our users, and the public</li>
                  <li>Enforcing our Terms of Service and other agreements</li>
                </ul>
              </section>

              {/* Section 3: Google AdSense & Advertising */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  3. Google AdSense & Third-Party Advertising
                </h2>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  3.1 Google AdSense
                </h3>
                <p className="mb-4 leading-relaxed">
                  Device Decode uses Google AdSense to display advertisements. Google AdSense and its partners use cookies and other tracking technologies to serve ads based on your prior visits to Device Decode and other websites on the internet. This is called personalized advertising.
                </p>
                <p className="mb-4 leading-relaxed">
                  <strong>You can opt-out of personalized advertising by visiting:</strong>
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><a href="https://adssettings.google.com" className="text-blue-600 hover:underline">Google Ads Settings</a> - Control how Google personalizes ads</li>
                  <li><a href="https://www.optoutnonpersonalizedads.com/" className="text-blue-600 hover:underline">Opt Out of Non-Personalized Ads</a></li>
                  <li>Your browser's privacy settings to disable cookies</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  3.2 Other Third-Party Advertisers
                </h3>
                <p className="leading-relaxed">
                  We may partner with other advertising networks that use cookies and tracking technologies similar to Google AdSense. These partners collect data to show you relevant ads across the internet.
                </p>
              </section>

              {/* Section 4: Cookies & Tracking */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  4. Cookies & Tracking Technologies
                </h2>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.1 What Are Cookies?
                </h3>
                <p className="mb-4 leading-relaxed">
                  Cookies are small files stored on your device that contain information about your browsing activity. They help us remember your preferences, improve site functionality, and provide personalized experiences.
                </p>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.2 Types of Cookies We Use
                </h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Essential Cookies:</strong> Required for basic site functionality (cannot be disabled)</li>
                  <li><strong>Performance Cookies:</strong> Help us understand how you use the site to improve performance</li>
                  <li><strong>Functional Cookies:</strong> Remember your preferences and personalization choices</li>
                  <li><strong>Analytics Cookies:</strong> Used by Google Analytics to track user behavior</li>
                  <li><strong>Advertising Cookies:</strong> Used by Google AdSense and partners to deliver targeted ads</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.3 Managing Cookies
                </h3>
                <p className="mb-4 leading-relaxed">
                  You can control cookies through:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Your browser settings - most browsers allow you to refuse cookies or alert you when cookies are being sent</li>
                  <li><a href="https://adssettings.google.com" className="text-blue-600 hover:underline">Google Ad Settings</a> - manage ad personalization</li>
                  <li>Our cookie consent banner when you first visit the site</li>
                </ul>

                <p className="leading-relaxed">
                  Note: Disabling cookies may affect the functionality of our Service and limit your user experience.
                </p>
              </section>

              {/* Section 5: Analytics & Tracking Services */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  5. Analytics & Third-Party Services
                </h2>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  5.1 Google Analytics
                </h3>
                <p className="mb-4 leading-relaxed">
                  We use Google Analytics to understand how visitors use our site, track page views, user behavior, and traffic patterns. Google Analytics uses cookies to collect anonymous data about your browsing activity. This data is processed by Google and used to generate reports about website usage.
                </p>
                <p className="mb-4 leading-relaxed">
                  <strong>Learn more:</strong> <a href="https://support.google.com/analytics" className="text-blue-600 hover:underline">Google Analytics Privacy</a>
                </p>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  5.2 Vercel Analytics
                </h3>
                <p className="mb-4 leading-relaxed">
                  We use Vercel Analytics to monitor website performance and user experience metrics. This helps us identify and fix performance issues to provide you with a faster, more reliable experience.
                </p>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  5.3 Microsoft Clarity
                </h3>
                <p className="leading-relaxed">
                  We use Microsoft Clarity to understand user interactions, identify usability issues, and improve the overall user experience through anonymous session recordings and heatmaps.
                </p>
              </section>

              {/* Section 6: Data Sharing & Disclosure */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  6. Data Sharing & Disclosure
                </h2>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  6.1 We Don't Sell Personal Data
                </h3>
                <p className="mb-4 leading-relaxed">
                  Device Decode does not sell, trade, or rent your personal information to third parties. We do not disclose personal information for their direct marketing purposes.
                </p>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  6.2 When We Do Share Information
                </h3>
                <p className="mb-4 leading-relaxed">
                  We may disclose your information in these limited circumstances:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Service Providers:</strong> Companies that help us operate the site (hosting, analytics, payment processing)</li>
                  <li><strong>Legal Compliance:</strong> When required by law, court order, or government request</li>
                  <li><strong>Safety & Protection:</strong> To protect our rights, privacy, safety, or property</li>
                  <li><strong>Business Transfers:</strong> If Device Decode is involved in a merger, acquisition, or bankruptcy</li>
                  <li><strong>With Your Consent:</strong> Any other circumstances where you explicitly approve sharing</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  6.3 Public Information
                </h3>
                <p className="leading-relaxed">
                  Any comments, reviews, or user-generated content you post publicly on our site may be viewed and shared by other users and potentially by third parties. Do not post personal information you don't want to be public.
                </p>
              </section>

              {/* Section 7: Data Security */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  7. Data Security & Protection
                </h2>

                <p className="mb-4 leading-relaxed">
                  Device Decode takes data security seriously and implements appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. Our security measures include:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>SSL/TLS encryption for data in transit</li>
                  <li>Secure servers and firewalls</li>
                  <li>Access controls and authentication protocols</li>
                  <li>Regular security audits and updates</li>
                  <li>Limited employee access to personal data</li>
                </ul>

                <p className="leading-relaxed">
                  However, no method of transmission over the internet or electronic storage is 100% secure. While we strive to protect your information, we cannot guarantee absolute security. Any transmission is at your own risk.
                </p>
              </section>

              {/* Section 8: Your Privacy Rights */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  8. Your Privacy Rights & Choices
                </h2>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  8.1 GDPR Rights (EU Residents)
                </h3>
                <p className="mb-4 leading-relaxed">
                  If you are located in the European Union, you have the following rights under the General Data Protection Regulation (GDPR):
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Right of Access:</strong> You can request a copy of the personal data we hold about you</li>
                  <li><strong>Right to Rectification:</strong> You can request corrections to inaccurate data</li>
                  <li><strong>Right to Erasure:</strong> You can request deletion of your personal data (right to be forgotten)</li>
                  <li><strong>Right to Data Portability:</strong> You can request your data in a machine-readable format</li>
                  <li><strong>Right to Object:</strong> You can object to processing of your data for marketing or profiling</li>
                  <li><strong>Right to Restrict Processing:</strong> You can request limitation of how your data is used</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  8.2 CCPA Rights (California Residents)
                </h3>
                <p className="mb-4 leading-relaxed">
                  If you are a California resident, you have rights under the California Consumer Privacy Act (CCPA):
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Right to Know:</strong> You can request what personal information we collect about you</li>
                  <li><strong>Right to Delete:</strong> You can request deletion of personal information we've collected</li>
                  <li><strong>Right to Opt-Out:</strong> You can opt-out of the sale of your personal information</li>
                  <li><strong>Right to Non-Discrimination:</strong> We won't discriminate against you for exercising your CCPA rights</li>
                </ul>

                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  8.3 How to Exercise Your Rights
                </h3>
                <p className="leading-relaxed">
                  To exercise any of these rights, please contact us at <strong>privacy@devicedecode.com</strong> with your request. We will respond within the timeframe required by applicable law.
                </p>
              </section>

              {/* Section 9: Retention */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  9. Data Retention
                </h2>

                <p className="mb-4 leading-relaxed">
                  We retain your personal information for as long as necessary to provide our Service and fulfill the purposes outlined in this Privacy Policy. Retention periods vary depending on the context of processing and our legal obligations:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Contact Forms:</strong> Retained for 1 year unless you request deletion</li>
                  <li><strong>Newsletter Subscribers:</strong> Retained until you unsubscribe</li>
                  <li><strong>Analytics Data:</strong> Retained for 14 months by default</li>
                  <li><strong>Log Data:</strong> Retained for security and troubleshooting purposes</li>
                  <li><strong>Comments & Reviews:</strong> Retained as long as publicly posted (unless you request removal)</li>
                </ul>

                <p className="leading-relaxed">
                  You can request deletion of your data at any time by contacting us at privacy@devicedecode.com.
                </p>
              </section>

              {/* Section 10: Children's Privacy */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  10. Children's Privacy
                </h2>

                <p className="mb-4 leading-relaxed">
                  Device Decode is not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13. If we discover that we have collected personal information from a child under 13, we will delete that information immediately. If you believe we have collected information from a child under 13, please contact us at privacy@devicedecode.com.
                </p>
                <p className="leading-relaxed">
                  For users between 13-18, we recommend parental supervision and encourage them to ask their parents before sharing any personal information online.
                </p>
              </section>

              {/* Section 11: Contact Us */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  11. Contact Us
                </h2>

                <p className="mb-4 leading-relaxed">
                  If you have questions, concerns, or requests regarding this Privacy Policy or our privacy practices, please contact us:
                </p>

                <div className="bg-blue-50 p-6 rounded-lg">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-blue-600 mt-1" />
                      <div>
                        <p className="font-semibold text-gray-900">Email:</p>
                        <p><a href="mailto:privacy@devicedecode.com" className="text-blue-600 hover:underline">privacy@devicedecode.com</a></p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Shield className="w-5 h-5 text-blue-600 mt-1" />
                      <div>
                        <p className="font-semibold text-gray-900">Privacy Contact:</p>
                        <p><a href="https://www.devicedecode.com/contact-us" className="text-blue-600 hover:underline">Contact Form</a></p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Eye className="w-5 h-5 text-blue-600 mt-1" />
                      <div>
                        <p className="font-semibold text-gray-900">Response Time:</p>
                        <p>We typically respond within 7-10 business days</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 12: Policy Changes */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  12. Changes to This Privacy Policy
                </h2>

                <p className="mb-4 leading-relaxed">
                  Device Decode reserves the right to modify this Privacy Policy at any time. Changes will be effective immediately upon posting to the website. Your continued use of our Service following the posting of modified Privacy Policy terms means you accept those changes.
                </p>
                <p className="mb-4 leading-relaxed">
                  For significant changes, we may notify you via email or display a prominent notice on the website before the changes become effective.
                </p>
                <p className="leading-relaxed">
                  <strong>Last Modified:</strong> February 28, 2025
                </p>
              </section>

              {/* Final Notice */}
              <section className="mt-12 p-6 bg-gray-100 rounded-lg">
                <p className="text-sm text-gray-600 leading-relaxed">
                  This Privacy Policy was last updated on February 28, 2025. We recommend reviewing this page periodically to stay informed about how we protect your privacy. If you have any questions about our privacy practices or this policy, please don't hesitate to contact us.
                </p>
              </section>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
// app/terms-conditions/page.js
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

// Server component - no 'use client' directive
export const metadata = {
  title: 'Terms of Service - Device Decode | Legal Terms and Conditions',
  description: 'Device Decode Terms of Service. Read our legal terms, conditions of use, user agreements, and policies governing the use of our mobile phone specifications database and review platform.',
  keywords: 'terms of service, legal terms, user agreement, terms and conditions, website terms, device decode terms, usage policy, service agreement, legal disclaimer, user responsibilities',
  robots: 'index, follow',
  openGraph: {
    title: 'Terms of Service - Device Decode',
    description: 'Legal terms and conditions for using Device Decode mobile phone specifications database and review platform.',
    url: 'https://www.devicedecode.com/terms-conditions',
    siteName: 'Device Decode',
    type: 'website',
    images: [
      {
        url: 'https://www.devicedecode.com/og-terms.png',
        width: 1200,
        height: 630,
        alt: 'Device Decode Terms of Service',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms of Service - Device Decode',
    description: 'Read our terms and conditions for using Device Decode services.',
    images: ['https://www.devicedecode.com/twitter-terms.png'],
  },
  alternates: {
    canonical: 'https://www.devicedecode.com/terms-conditions',
  },
};

// Structured data for better SEO
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Terms of Service",
  "description": "Device Decode Terms of Service - Legal terms and conditions",
  "url": "https://www.devicedecode.com/terms-conditions",
  "isPartOf": {
    "@type": "WebSite",
    "name": "Device Decode",
    "url": "https://www.devicedecode.com"
  },
  "breadcrumb": {
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://www.devicedecode.com"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Terms of Service",
        "item": "https://www.devicedecode.com/terms-conditions"
      }
    ]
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

export default function TermsOfServicePage() {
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
              aria-label="Back to Home"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </nav>
          
          {/* Main Content */}
          <article className="bg-white rounded-lg shadow-lg p-8 md:p-12">
            <header>
              <h1 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                Terms of Service
              </h1>
              <p className="text-gray-600 mb-8 font-medium">
                <time dateTime="2025-02-28">Last Updated: February 28, 2025</time>
              </p>
            </header>
            
            <div className="prose prose-lg max-w-none text-gray-700">
              {/* Introduction */}
              <section className="mb-8">
                <p className="leading-relaxed mb-4">
                  Welcome to Device Decode (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). These Terms of Service (&quot;Terms&quot;) govern your use of our website located at www.devicedecode.com (the &quot;Service&quot;) operated by Device Decode. Our Service provides comprehensive mobile phone specifications, reviews, comparisons, and technology information to help users make informed decisions about mobile devices.
                </p>
                <p className="leading-relaxed">
                  By accessing or using our Service, you agree to be bound by these Terms. If you disagree with any part of these terms, then you may not access the Service. These Terms apply to all visitors, users, and others who access or use the Service. Please read these Terms carefully before using our Service.
                </p>
              </section>
              
              {/* Section 1: Acceptance of Terms */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  1. Acceptance of Terms
                </h2>
                <p className="mb-4 leading-relaxed">
                  By accessing and using Device Decode, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with these Terms, you are prohibited from using or accessing this site.
                </p>
                <p className="mb-4 leading-relaxed">
                  These Terms constitute a legally binding agreement between you and Device Decode. Your continued use of the Service following the posting of changes to these Terms will mean you accept those changes. We reserve the right to update or modify these Terms at any time without prior notice.
                </p>
                <p className="leading-relaxed">
                  You must be at least 13 years of age to use our Service. By using the Service, you represent and warrant that you are at least 13 years old and have the legal capacity to enter into these Terms.
                </p>
              </section>
              
              {/* Section 2: Use of Service */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  2. Use of Service
                </h2>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  2.1 Permitted Use
                </h3>
                <p className="mb-4 leading-relaxed">
                  Device Decode grants you a limited, non-exclusive, non-transferable, revocable license to access and use our Service for personal, non-commercial purposes. You may view, download, and print pages from the website for your personal use, subject to the restrictions set out in these Terms.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  2.2 Prohibited Uses
                </h3>
                <p className="mb-4 leading-relaxed">
                  You may not use our Service:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>For any unlawful purpose or to solicit others to perform unlawful acts</li>
                  <li>To violate any international, federal, provincial, or state regulations, rules, laws, or local ordinances</li>
                  <li>To infringe upon or violate our intellectual property rights or the intellectual property rights of others</li>
                  <li>To harass, abuse, insult, harm, defame, slander, disparage, intimidate, or discriminate</li>
                  <li>To submit false or misleading information</li>
                  <li>To upload or transmit viruses or any other type of malicious code</li>
                  <li>To collect or track the personal information of others</li>
                  <li>To spam, phish, pharm, pretext, spider, crawl, or scrape</li>
                  <li>For any obscene or immoral purpose</li>
                  <li>To interfere with or circumvent the security features of the Service</li>
                  <li>To copy, reproduce, distribute, or create derivative works from our content without permission</li>
                  <li>To use automated systems or software to extract data from the website</li>
                </ul>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  2.3 Account Responsibilities
                </h3>
                <p className="leading-relaxed">
                  If you create an account with us, you are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account. You must notify us immediately upon becoming aware of any breach of security or unauthorized use of your account.
                </p>
              </section>
              
              {/* Section 3: Information Disclaimer */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  3. Information Disclaimer and Accuracy
                </h2>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  3.1 Accuracy of Information
                </h3>
                <p className="mb-4 leading-relaxed">
                  Device Decode strives to provide accurate, complete, and up-to-date information about mobile devices, specifications, and technology. However, we cannot guarantee that all information on our website is 100% accurate, complete, reliable, current, or error-free. The mobile technology industry changes rapidly, and specifications may be updated by manufacturers without notice.
                </p>
                <p className="mb-4 leading-relaxed">
                  All information provided on Device Decode is for general informational purposes only. We make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, suitability, or availability of the information, products, services, or related graphics contained on the website.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  3.2 Not Professional Advice
                </h3>
                <p className="mb-4 leading-relaxed">
                  The information, reviews, and opinions expressed on Device Decode should not be considered professional advice. Our content is intended for informational and educational purposes only. Before making any purchasing decisions based on our information, we recommend:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Verifying specifications with official manufacturer sources</li>
                  <li>Consulting with qualified professionals when needed</li>
                  <li>Conducting your own research and due diligence</li>
                  <li>Considering your personal needs and circumstances</li>
                </ul>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  3.3 Product Reviews and Opinions
                </h3>
                <p className="mb-4 leading-relaxed">
                  Product reviews and ratings on Device Decode represent our opinions or those of our contributors and users. These are subjective assessments based on our testing methodology and experience. Individual experiences with products may vary, and we cannot guarantee that you will have the same experience with any product we review.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  3.4 No Endorsement
                </h3>
                <p className="leading-relaxed">
                  Device Decode does not sell products directly. References to any brands, products, services, manufacturers, or companies do not constitute or imply endorsement, sponsorship, or recommendation by Device Decode unless explicitly stated. All product names, logos, and brands are property of their respective owners.
                </p>
              </section>
              
              {/* Section 4: User Contributions */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  4. User Contributions and Content
                </h2>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.1 User-Generated Content
                </h3>
                <p className="mb-4 leading-relaxed">
                  Our Service may allow you to post, submit, publish, display, or transmit content including but not limited to comments, reviews, ratings, feedback, suggestions, or other materials (&quot;User Content&quot;). All User Content must comply with these Terms of Service.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.2 License Grant
                </h3>
                <p className="mb-4 leading-relaxed">
                  By posting User Content to our Service, you grant Device Decode a non-exclusive, worldwide, royalty-free, perpetual, irrevocable, sublicensable, and transferable license to use, reproduce, distribute, prepare derivative works of, display, perform, and otherwise exploit such User Content in any media formats and through any media channels.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.3 User Representations
                </h3>
                <p className="mb-4 leading-relaxed">
                  By submitting User Content, you represent and warrant that:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>You own or have the necessary rights to the content you post</li>
                  <li>Your use of the content does not infringe any third party&apos;s rights</li>
                  <li>Your content does not contain viruses, malware, or harmful code</li>
                  <li>Your content is not false, misleading, or deceptive</li>
                  <li>Your content does not violate any applicable laws or regulations</li>
                  <li>Your content does not contain personally identifiable information of third parties</li>
                </ul>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.4 Prohibited Content
                </h3>
                <p className="mb-4 leading-relaxed">
                  You agree not to submit User Content that:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Is illegal, threatening, abusive, harassing, defamatory, or invasive of privacy</li>
                  <li>Is obscene, vulgar, pornographic, or otherwise offensive</li>
                  <li>Promotes discrimination, bigotry, racism, hatred, or harm against any individual or group</li>
                  <li>Is violent or threatening or promotes violence or actions that are threatening</li>
                  <li>Promotes illegal or harmful activities or substances</li>
                  <li>Infringes any patent, trademark, copyright, or other proprietary rights</li>
                  <li>Contains advertising, promotional materials, or spam</li>
                </ul>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  4.5 Content Moderation
                </h3>
                <p className="leading-relaxed">
                  We reserve the right, but not the obligation, to monitor, edit, or remove any User Content at our sole discretion for any reason without notice. We may also suspend or terminate your access to the Service for violating these content guidelines.
                </p>
              </section>
              
              {/* Section 5: Intellectual Property */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  5. Intellectual Property Rights
                </h2>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  5.1 Our Intellectual Property
                </h3>
                <p className="mb-4 leading-relaxed">
                  The Service and its original content (excluding User Content), features, functionality, design, and all associated intellectual property rights are and will remain the exclusive property of Device Decode and its licensors. The Service is protected by copyright, trademark, and other laws. Our trademarks and trade dress may not be used in connection with any product or service without our prior written consent.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  5.2 Limited License to Users
                </h3>
                <p className="mb-4 leading-relaxed">
                  Subject to your compliance with these Terms, we grant you a limited, non-exclusive, non-transferable, non-sublicensable, revocable license to access and use the Service for your personal, non-commercial use. This license does not include any right to:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Resell or make commercial use of our Service or content</li>
                  <li>Collect and use any product listings, descriptions, or prices</li>
                  <li>Make derivative use of our Service or content</li>
                  <li>Download or copy account information for the benefit of another merchant</li>
                  <li>Use data mining, robots, or similar data gathering and extraction tools</li>
                </ul>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  5.3 Copyright Infringement
                </h3>
                <p className="leading-relaxed">
                  We respect the intellectual property rights of others. If you believe that any content on our Service violates your copyright, please contact us with detailed information about the alleged infringement.
                </p>
              </section>
              
              {/* Section 6: Third-Party Links and Services */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  6. Third-Party Links and Services
                </h2>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  6.1 External Links
                </h3>
                <p className="mb-4 leading-relaxed">
                  Our Service may contain links to third-party websites, advertisers, services, special offers, or other events or activities that are not owned or controlled by Device Decode. We do not endorse or assume any responsibility for any such third-party sites, information, materials, products, or services.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  6.2 Third-Party Terms
                </h3>
                <p className="mb-4 leading-relaxed">
                  If you access a third-party website from our Service, you do so at your own risk, and you understand that these Terms and our Privacy Policy do not apply to your use of such sites. You should review the terms and policies of any third-party website before using them.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  6.3 Affiliate Relationships
                </h3>
                <p className="leading-relaxed">
                  Device Decode may participate in affiliate marketing programs. This means we may receive a commission if you click on certain links and make a purchase. These affiliate relationships do not influence our editorial content or reviews. We always disclose when affiliate links are present.
                </p>
              </section>
              
              {/* Section 7: Privacy */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  7. Privacy Policy
                </h2>
                <p className="mb-4 leading-relaxed">
                  Your use of our Service is also governed by our Privacy Policy. Please review our Privacy Policy, which also governs the Site and informs users of our data collection practices. By using the Service, you consent to our collection and use of personal data as outlined in the Privacy Policy.
                </p>
                <p className="leading-relaxed">
                  We are committed to protecting your privacy and handling your data in an open and transparent manner. The Privacy Policy is available at: <Link href="/privacy-policy" className="text-blue-600 hover:text-blue-800">www.devicedecode.com/privacy-policy</Link>
                </p>
              </section>
              
              {/* Section 8: Termination */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  8. Termination
                </h2>
                <p className="mb-4 leading-relaxed">
                  We may terminate or suspend your access to our Service immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.
                </p>
                <p className="mb-4 leading-relaxed">
                  Upon termination, your right to use the Service will cease immediately. If you wish to terminate your account, you may simply discontinue using the Service or contact us to request account deletion.
                </p>
                <p className="leading-relaxed">
                  All provisions of the Terms which by their nature should survive termination shall survive termination, including, without limitation, ownership provisions, warranty disclaimers, indemnity, and limitations of liability.
                </p>
              </section>
              
              {/* Section 9: Disclaimers */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  9. Disclaimers and Warranty
                </h2>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  9.1 &quot;As Is&quot; Basis
                </h3>
                <p className="mb-4 leading-relaxed">
                  Your use of our Service is at your sole risk. The Service is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis. The Service is provided without warranties of any kind, whether express or implied, including, but not limited to, implied warranties of merchantability, fitness for a particular purpose, non-infringement, or course of performance.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  9.2 No Warranties
                </h3>
                <p className="mb-4 leading-relaxed">
                  Device Decode, its subsidiaries, affiliates, and licensors do not warrant that:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>The Service will function uninterrupted, secure, or available at any particular time or location</li>
                  <li>Any errors or defects will be corrected</li>
                  <li>The Service is free of viruses or other harmful components</li>
                  <li>The results of using the Service will meet your requirements</li>
                  <li>The information provided is accurate, reliable, or complete</li>
                </ul>
              </section>
              
              {/* Section 10: Limitation of Liability */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  10. Limitation of Liability
                </h2>
                <p className="mb-4 leading-relaxed">
                  To the maximum extent permitted by applicable law, in no event shall Device Decode, its affiliates, directors, employees, partners, agents, suppliers, or licensors be liable for any indirect, incidental, special, consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Your use or inability to use the Service</li>
                  <li>Any unauthorized access to or use of our servers and/or any personal information stored therein</li>
                  <li>Any interruption or cessation of transmission to or from the Service</li>
                  <li>Any bugs, viruses, trojan horses, or the like that may be transmitted through the Service</li>
                  <li>Any errors or omissions in any content or for any loss or damage incurred as a result of your use of any content</li>
                  <li>The defamatory, offensive, or illegal conduct of any third party</li>
                </ul>
                <p className="leading-relaxed">
                  In no event shall Device Decode&apos;s total liability to you for all damages, losses, and causes of action exceed the amount paid by you, if any, for accessing the Service.
                </p>
              </section>
              
              {/* Section 11: Indemnification */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  11. Indemnification
                </h2>
                <p className="leading-relaxed">
                  You agree to defend, indemnify, and hold harmless Device Decode, its affiliates, licensors, and service providers, and its and their respective officers, directors, employees, contractors, agents, licensors, suppliers, successors, and assigns from and against any claims, liabilities, damages, judgments, awards, losses, costs, expenses, or fees (including reasonable attorneys&apos; fees) arising out of or relating to your violation of these Terms or your use of the Service.
                </p>
              </section>
              
              {/* Section 12: Governing Law */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  12. Governing Law and Jurisdiction
                </h2>
                <p className="mb-4 leading-relaxed">
                  These Terms shall be governed and construed in accordance with the laws of the jurisdiction in which Device Decode operates, without regard to its conflict of law provisions. Our failure to enforce any right or provision of these Terms will not be considered a waiver of those rights.
                </p>
                <p className="leading-relaxed">
                  Any disputes arising out of or relating to these Terms or the Service shall be resolved through binding arbitration in accordance with the applicable arbitration rules, except that either party may seek injunctive or other equitable relief in a court of competent jurisdiction.
                </p>
              </section>
              
              {/* Section 13: Severability */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  13. Severability
                </h2>
                <p className="leading-relaxed">
                  If any provision of these Terms is held to be invalid or unenforceable by a court, the remaining provisions of these Terms will remain in effect. These Terms constitute the entire agreement between us regarding our Service and supersede and replace any prior agreements we might have had between us regarding the Service.
                </p>
              </section>
              
              {/* Section 14: Changes to Terms */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  14. Changes to Terms
                </h2>
                <p className="mb-4 leading-relaxed">
                  We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material, we will provide at least 30 days&apos; notice prior to any new terms taking effect by posting a notice on our homepage or sending you an email if we have your contact information.
                </p>
                <p className="leading-relaxed">
                  What constitutes a material change will be determined at our sole discretion. By continuing to access or use our Service after any revisions become effective, you agree to be bound by the revised terms. If you do not agree to the new terms, you are no longer authorized to use the Service.
                </p>
              </section>
              
              {/* Section 15: Contact Information */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  15. Contact Us
                </h2>
                <p className="mb-4 leading-relaxed">
                  If you have any questions about these Terms of Service, please contact us:
                </p>
                <div className="bg-gray-100 p-6 rounded-lg">
                  <ul className="space-y-2">
                    <li><strong>Website:</strong> www.devicedecode.com</li>
                    <li><strong>Email:</strong> legal@devicedecode.com</li>
                    <li><strong>Contact Form:</strong> <Link href="/contact-us" className="text-blue-600 hover:text-blue-800">www.devicedecode.com/contact-us</Link></li>
                    <li><strong>Response Time:</strong> We aim to respond within 48-72 business hours</li>
                  </ul>
                </div>
              </section>
              
              {/* Section 16: Additional Terms */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  16. Additional Terms
                </h2>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  16.1 Entire Agreement
                </h3>
                <p className="mb-4 leading-relaxed">
                  These Terms, together with our Privacy Policy and any other legal notices published by us on the Service, constitute the entire agreement between you and Device Decode concerning the use of the Service.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  16.2 Waiver
                </h3>
                <p className="mb-4 leading-relaxed">
                  No waiver of any term of these Terms shall be deemed a further or continuing waiver of such term or any other term, and Device Decode&apos;s failure to assert any right or provision under these Terms shall not constitute a waiver of such right or provision.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  16.3 Assignment
                </h3>
                <p className="mb-4 leading-relaxed">
                  You may not assign or transfer these Terms, by operation of law or otherwise, without Device Decode&apos;s prior written consent. Any attempt by you to assign or transfer these Terms without such consent will be null and void. Device Decode may freely assign or transfer these Terms without restriction.
                </p>
                
                <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800">
                  16.4 Force Majeure
                </h3>
                <p className="leading-relaxed">
                  Device Decode shall not be liable for any failure or delay in performance under these Terms which is due to fire, flood, earthquake, governmental action, war, terrorism, epidemic, pandemic, or other unforeseeable cause beyond our reasonable control.
                </p>
              </section>
              
              {/* Acknowledgment */}
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900">
                  17. Acknowledgment
                </h2>
                <p className="leading-relaxed">
                  BY USING THE SERVICE OR OTHER SERVICES PROVIDED BY US, YOU ACKNOWLEDGE THAT YOU HAVE READ THESE TERMS OF SERVICE AND AGREE TO BE BOUND BY THEM.
                </p>
              </section>
              
              {/* Footer Note */}
              <div className="mt-12 pt-8 border-t border-gray-300">
                <p className="text-sm text-gray-600">
                  These Terms of Service were last reviewed and updated on February 28, 2025. Device Decode is committed to providing transparent and fair terms for all users. We encourage you to review these Terms periodically for any changes.
                </p>
                <p className="text-sm text-gray-600 mt-4">
                  © 2025 Device Decode. All rights reserved. Device Decode and its logo are trademarks of Device Decode. All other trademarks are the property of their respective owners.
                </p>
              </div>
            </div>
          </article>
          
          {/* Related Links */}
          <nav className="mt-8 p-6 bg-white rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Related Legal Pages</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/privacy-policy" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/cookie-policy" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href="/contact-us" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Contact Us
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </>
  );
}
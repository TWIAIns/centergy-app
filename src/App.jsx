import React, { useState, useEffect, useRef } from 'react';
import { parseCSV, processRebateData } from './utils/csvParser';

// Brand Colors
const colors = {
    vibrantLime: '#95D904',
    freshGreen: '#ABD904',
    brightYellow: '#F2E416',
    goldenYellow: '#F2CE16',
    darkGreen: '#2D5016',
    white: '#FFFFFF',
    offWhite: '#F8FDF0',
    lightGray: '#F5F5F5',
    gray: '#6B7280',
    darkGray: '#374151',
};

// Sample Rebate Data (Fallback)
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ error, errorInfo });
        console.error("Uncaught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ padding: 20, color: 'red', border: '1px solid red', margin: 20 }}>
                    <h1>Something went wrong.</h1>
                    <details style={{ whiteSpace: 'pre-wrap' }}>
                        {this.state.error && this.state.error.toString()}
                        <br />
                        {this.state.errorInfo && this.state.errorInfo.componentStack}
                    </details>
                </div>
            );
        }
        return this.props.children;
    }
}

const sampleRebates = [
    {
        rebate_id: 'PGE-001',
        utility_name: 'Pacific Gas & Electric',
        program_name: 'Residential HVAC Upgrade',
        description: 'Rebates for high-efficiency HVAC installations.',
        rebate_amount_min: 1200,
        rebate_amount_max: 1500,
        eligible_trades: ['HVAC', 'Electrical'],
        required_certifications: ['EPA 608'],
        geographic_coverage: { states: ['CA'], counties: ['All'] },
        program_status: 'active',
        deadline: '2025-03-15',
        bemo_payout: 1250,
        payment_timeline_days: 48,
        match_score: 98,
        tags: ['HVAC SPECIALIST'],
    },
    {
        rebate_id: 'SCE-002',
        utility_name: 'Southern California Edison',
        program_name: 'Heat Pump Water Heater',
        description: 'Instant rebates for heat pump water heaters.',
        rebate_amount_min: 2000,
        rebate_amount_max: 2250,
        eligible_trades: ['HVAC', 'Plumbing'],
        required_certifications: ['EPA 608'],
        geographic_coverage: { states: ['CA'], counties: ['All'] },
        program_status: 'active',
        deadline: '2025-06-30',
        bemo_payout: 1875,
        payment_timeline_days: 72,
        match_score: 85,
        tags: ['HEAT PUMP'],
        instant_credit: true,
    },
    {
        rebate_id: 'SOL-005',
        utility_name: 'SunState Power',
        program_name: 'Solar Storage Incentive',
        description: 'Incentives for residential battery storage.',
        rebate_amount_min: 3000,
        rebate_amount_max: 5000,
        eligible_trades: ['Solar & Energy Storage', 'Electrical'],
        required_certifications: ['NABCEP Certified'],
        geographic_coverage: { states: ['FL', 'CA', 'TX'], counties: ['All'] },
        program_status: 'active',
        deadline: '2025-10-01',
        bemo_payout: 3500,
        payment_timeline_days: 60,
        match_score: 92,
        tags: ['SOLAR', 'BATTERY'],
    },
    {
        rebate_id: 'ROOF-006',
        utility_name: 'Cool Roof Alliance',
        program_name: 'Cool Roof Rebate',
        description: 'Rebates for installing reflective roofing materials.',
        rebate_amount_min: 500,
        rebate_amount_max: 1000,
        eligible_trades: ['Roofing', 'General Contracting'],
        required_certifications: ['State Licensed'],
        geographic_coverage: { states: ['TX', 'FL', 'AZ'], counties: ['All'] },
        program_status: 'active',
        deadline: '2025-08-31',
        bemo_payout: 850,
        payment_timeline_days: 30,
        match_score: 75,
        tags: ['ROOFING'],
    },
    {
        rebate_id: 'LAND-007',
        utility_name: 'EcoWater District',
        program_name: 'Water Smart Landscape',
        description: 'Cash for grass replacement.',
        rebate_amount_min: 1000,
        rebate_amount_max: 1500,
        eligible_trades: ['Landscaping'],
        required_certifications: ['State Licensed'],
        geographic_coverage: { states: ['CA', 'AZ', 'NV'], counties: ['All'] },
        program_status: 'active',
        deadline: '2025-11-30',
        bemo_payout: 1500,
        payment_timeline_days: 45,
        match_score: 68,
        tags: ['WATER SAVING'],
    },
];

// Confetti Component
const Confetti = ({ active }) => {
    const [particles, setParticles] = useState([]);

    useEffect(() => {
        if (active) {
            const newParticles = Array.from({ length: 150 }, (_, i) => ({
                id: i,
                x: Math.random() * 100,
                delay: Math.random() * 2,
                duration: 2 + Math.random() * 2,
                color: [colors.vibrantLime, colors.freshGreen, colors.brightYellow, colors.goldenYellow][Math.floor(Math.random() * 4)],
                size: 8 + Math.random() * 8,
                rotation: Math.random() * 360,
            }));
            setParticles(newParticles);
        }
    }, [active]);

    if (!active) return null;

    return (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1000, overflow: 'hidden' }}>
            {particles.map((p) => (
                <div
                    key={p.id}
                    style={{
                        position: 'absolute',
                        left: `${p.x}%`,
                        top: '-20px',
                        width: p.size,
                        height: p.size,
                        backgroundColor: p.color,
                        borderRadius: Math.random() > 0.5 ? '50%' : '2px',
                        transform: `rotate(${p.rotation}deg)`,
                        animation: `confettiFall ${p.duration}s ease-out ${p.delay}s forwards`,
                    }}
                />
            ))}
            <style>{`
        @keyframes confettiFall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
        </div>
    );
};

// Animated Checkmark
const AnimatedCheckmark = ({ size = 120 }) => (
    <svg width={size} height={size} viewBox="0 0 120 120">
        <circle
            cx="60"
            cy="60"
            r="54"
            fill={colors.vibrantLime}
            style={{ animation: 'scaleIn 0.5s ease-out' }}
        />
        <path
            d="M35 60 L52 77 L85 44"
            fill="none"
            stroke="white"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
                strokeDasharray: 80,
                strokeDashoffset: 80,
                animation: 'drawCheck 0.6s ease-out 0.3s forwards',
            }}
        />
        <style>{`
      @keyframes scaleIn {
        0% { transform: scale(0); opacity: 0; }
        50% { transform: scale(1.1); }
        100% { transform: scale(1); opacity: 1; }
      }
      @keyframes drawCheck {
        to { stroke-dashoffset: 0; }
      }
    `}</style>
    </svg>
);

// Logo Component
const Logo = ({ size = 80 }) => (
    <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img
            src="/centergy_logo.png"
            alt="Centergy Logo"
            style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain'
            }}
        />
    </div>
);

// Progress Bar Component
const ProgressBar = ({ steps, currentStep }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 0' }}>
        {steps.map((step, idx) => (
            <React.Fragment key={idx}>
                <div style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 2,
                    background: idx < currentStep ? colors.vibrantLime : idx === currentStep ? `linear-gradient(90deg, ${colors.vibrantLime} 50%, #E5E7EB 50%)` : '#E5E7EB',
                    transition: 'background 0.3s ease',
                }} />
            </React.Fragment>
        ))}
    </div>
);

// Chip/Tag Component
const Chip = ({ label, selected, onClick, selectable = true }) => (
    <button
        onClick={onClick}
        style={{
            padding: '12px 20px',
            borderRadius: 50,
            border: `2px solid ${selected ? colors.vibrantLime : '#E5E7EB'}`,
            background: selected ? colors.vibrantLime : colors.white,
            color: selected ? colors.white : colors.darkGray,
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 15,
            fontWeight: 500,
            cursor: selectable ? 'pointer' : 'default',
            transition: 'all 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
        }}
    >
        {selected && (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z" />
            </svg>
        )}
        {label}
    </button>
);

// Rebate Card Component
const RebateCard = ({ rebate, onViewDetails }) => (
    <div style={{
        background: colors.white,
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        cursor: 'pointer',
    }}
        onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.12)';
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.08)';
        }}
    >
        {/* Header */}
        <div style={{
            background: `linear-gradient(135deg, ${colors.darkGreen} 0%, #3D6B1E 100%)`,
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
        }}>
            <span style={{ color: colors.white, fontSize: 12, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}>
                {rebate.utility_name}
            </span>
            {rebate.match_score >= 90 && (
                <svg width="20" height="20" viewBox="0 0 20 20" fill={colors.vibrantLime}>
                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
                </svg>
            )}
        </div>

        {/* Content */}
        <div style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                        width: 48,
                        height: 48,
                        background: `linear-gradient(135deg, ${colors.vibrantLime}20, ${colors.freshGreen}20)`,
                        borderRadius: 12,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.vibrantLime}>
                            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke={colors.vibrantLime} strokeWidth="2" fill="none" />
                        </svg>
                    </div>
                    <div>
                        <div style={{ fontSize: 28, fontWeight: 700, color: colors.darkGray }}>
                            ${rebate.rebate_amount_max.toLocaleString()}
                        </div>
                        <div style={{ fontSize: 13, color: colors.gray }}>
                            {rebate.program_name}
                        </div>
                    </div>
                </div>

                {/* Match Score */}
                <div style={{
                    position: 'relative',
                    width: 56,
                    height: 56,
                }}>
                    <svg width="56" height="56" viewBox="0 0 56 56">
                        <circle cx="28" cy="28" r="24" fill="none" stroke="#E5E7EB" strokeWidth="4" />
                        <circle
                            cx="28"
                            cy="28"
                            r="24"
                            fill="none"
                            stroke={rebate.match_score >= 80 ? colors.vibrantLime : colors.goldenYellow}
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeDasharray={`${rebate.match_score * 1.5} 150`}
                            transform="rotate(-90 28 28)"
                        />
                    </svg>
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: colors.darkGray }}>{rebate.match_score}%</span>
                        <span style={{ fontSize: 8, color: colors.gray, textTransform: 'uppercase' }}>MATCH</span>
                    </div>
                </div>
            </div>

            {/* Tags */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {rebate.tags.map((tag, idx) => (
                    <span key={idx} style={{
                        padding: '4px 10px',
                        background: idx === 0 ? `${colors.vibrantLime}20` : colors.lightGray,
                        color: idx === 0 ? colors.darkGreen : colors.gray,
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                    }}>
                        {tag}
                    </span>
                ))}
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {rebate.limited_funds ? (
                        <>
                            <span style={{ color: '#EF4444', fontSize: 13 }}>⚠</span>
                            <span style={{ color: '#EF4444', fontSize: 13, fontWeight: 500 }}>Limited Funds</span>
                        </>
                    ) : rebate.instant_credit ? (
                        <>
                            <svg width="14" height="14" viewBox="0 0 14 14" fill={colors.vibrantLime}>
                                <path d="M7 0L8.5 5H14L9.5 8L11 14L7 10L3 14L4.5 8L0 5H5.5L7 0Z" />
                            </svg>
                            <span style={{ color: colors.vibrantLime, fontSize: 13, fontWeight: 500 }}>Instant Credit</span>
                        </>
                    ) : (
                        <>
                            <span style={{ color: colors.goldenYellow, fontSize: 13 }}>⏱</span>
                            <span style={{ color: colors.gray, fontSize: 13 }}>Ends in {Math.ceil((new Date(rebate.deadline) - new Date()) / (1000 * 60 * 60 * 24))} days</span>
                        </>
                    )}
                </div>
                <button
                    onClick={() => onViewDetails(rebate)}
                    style={{
                        padding: '10px 20px',
                        background: colors.vibrantLime,
                        color: colors.white,
                        border: 'none',
                        borderRadius: 8,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                    }}
                >
                    View Details
                </button>
            </div>
        </div>
    </div>
);

// Chat Message Component
const ChatMessage = ({ message, isBot, children }) => (
    <div style={{
        display: 'flex',
        gap: 12,
        marginBottom: 20,
        animation: 'fadeInUp 0.3s ease-out',
    }}>
        {isBot && (
            <div style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
            }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill={colors.white}>
                    <path d="M10 2L12 8H18L13 12L15 18L10 14L5 18L7 12L2 8H8L10 2Z" />
                </svg>
            </div>
        )}
        <div style={{
            background: isBot ? colors.white : `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
            color: isBot ? colors.darkGray : colors.white,
            padding: '16px 20px',
            borderRadius: isBot ? '4px 16px 16px 16px' : '16px 4px 16px 16px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
            maxWidth: '80%',
            marginLeft: isBot ? 0 : 'auto',
        }}>
            {message && <p style={{ margin: 0, lineHeight: 1.6 }}>{message}</p>}
            {children}
        </div>
        <style>{`
      @keyframes fadeInUp {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `}</style>
    </div>
);

// Adobe Sign Widget
const AdobeSignWidget = () => {
    const scriptSrc = "https://na1.documents.adobe.com/public/embeddedWidget?wid=CBFCIBAA3AAABLblqZhAp4wZJw7i85H9GZ1deyRqgGytA_VAqVR5UsxUO4EIkiVPkKmyLDBY-SXVl_hfEKHY*";

    const iframeContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
                body, html { margin: 0; padding: 0; height: 100%; overflow: hidden; background: #fff; }
                /* Ensure Adobe's iframe takes full height if it generates one */
                iframe { width: 100% !important; height: 100% !important; border: none !important; }
            </style>
          </head>
          <body>
            <script type='text/javascript' language='JavaScript' src='${scriptSrc}'></script>
          </body>
        </html>
    `;

    return (
        <div
            style={{
                height: 600,
                border: `1px solid ${colors.lightGray}`,
                borderRadius: 16,
                overflow: 'hidden',
                marginTop: 24,
                position: 'relative',
                background: colors.white
            }}
        >
            <iframe
                srcDoc={iframeContent}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title="Adobe Sign Agreement"
            />
        </div>
    );
};

// Main App Component
// Main Component
function CentergyApp() {
    const [currentView, setCurrentView] = useState('welcome');
    const [chatStep, setChatStep] = useState(0);
    const [userProfile, setUserProfile] = useState({
        trades: [],
        certifications: [],
        state: '',
        workAreas: [],
        businessSize: '',
        rebateExperience: '',
        email: '',
    });
    const [rebateExperience, setRebateExperience] = useState('');
    const [email, setEmail] = useState('');

    // Data Loading State
    const [rebates, setRebates] = useState(sampleRebates);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadRebates = async () => {
            try {
                const response = await fetch('/rebates.csv');
                const text = await response.text();
                const rawData = parseCSV(text);
                const processed = processRebateData(rawData);
                if (processed && processed.length > 0) {
                    setRebates(processed);
                } else {
                    console.warn('CSV empty, using fallback');
                    setRebates(sampleRebates);
                }
                setIsLoading(false);
            } catch (error) {
                console.error('Failed to load rebates:', error);
                setIsLoading(false);
            }
        };
        loadRebates();
    }, []);

    const [selectedRebate, setSelectedRebate] = useState(null);
    const [onboardingStep, setOnboardingStep] = useState(0);
    const [insuranceOption, setInsuranceOption] = useState(null);
    const [showSaveModal, setShowSaveModal] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);
    const [zipCode, setZipCode] = useState('94105');
    const [showSignWidget, setShowSignWidget] = useState(false);

    const chatContainerRef = useRef(null);

    const trades = ['HVAC', 'Electrical', 'Plumbing', 'Roofing', 'Insulation', 'General Contracting', 'Solar & Energy Storage', 'Landscaping'];
    const certifications = ['EPA 608', 'NATE Certified', 'BPI Certified', 'RESNET HERS Rater', 'State Licensed', 'NABCEP Certified', 'Lead-Safe Certified'];
    const states = ['Alabama', 'California', 'Florida', 'Georgia', 'New York', 'Texas'];
    const businessSizes = ['Solo Contractor', 'Small Team (2-5)', 'Medium Company (6-20)', 'Large Company (20+)'];
    const rebateExperiences = ['Yes - frequently', 'Yes - a few times', 'No - this is new to me'];

    const handleTradeSelect = (trade) => {
        setUserProfile(prev => ({
            ...prev,
            trades: prev.trades.includes(trade)
                ? prev.trades.filter(t => t !== trade)
                : [...prev.trades, trade]
        }));
    };

    const handleCertificationSelect = (cert) => {
        setUserProfile(prev => ({
            ...prev,
            certifications: prev.certifications.includes(cert)
                ? prev.certifications.filter(c => c !== cert)
                : [...prev.certifications, cert]
        }));
    };

    // Filter based on loaded rebates
    const filteredRebates = React.useMemo(() => {
        return rebates.filter(rebate => {
            const matchesTrade = userProfile.trades.length === 0 ||
                rebate.eligible_trades.some(t => userProfile.trades.includes(t));

            // Basic Zip Check - in real app would use strict mapping
            // For now, if user entered a zip, we assume they want to filter
            // Here we check if the rebate has state 'Nationwide' or matches text.
            // Since we don't have a real Zip->State map, we'll keep it broad for 'All'
            // or if the rebate isn't restricted.
            const matchesZip = true; // Placeholder until Zip-to-State mapping is added

            return matchesTrade && matchesZip;
        });
    }, [rebates, userProfile.trades]);

    // Welcome Screen
    if (currentView === 'welcome') {
        return (
            <div style={{
                minHeight: '100vh',
                background: `linear-gradient(180deg, ${colors.offWhite} 0%, ${colors.white} 100%)`,
                display: 'flex',
                flexDirection: 'column',
                fontFamily: "'DM Sans', sans-serif",
            }}>
                {/* Progress indicator */}
                <div style={{ display: 'flex', gap: 8, padding: 16 }}>
                    {[colors.vibrantLime, colors.freshGreen, colors.brightYellow, colors.goldenYellow].map((color, idx) => (
                        <div key={idx} style={{ flex: 1, height: 4, background: color, borderRadius: 2 }} />
                    ))}
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                    <Logo size={140} />

                    <h1 style={{
                        fontSize: 48,
                        fontWeight: 800,
                        background: `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        margin: '24px 0 8px',
                        letterSpacing: -1,
                    }}>
                        CENTERGY
                    </h1>
                    <p style={{ color: colors.gray, fontSize: 14, letterSpacing: 2, textTransform: 'uppercase', margin: 0 }}>
                        BY BEMO SOLUTIONS INC.
                    </p>

                    <div style={{ marginTop: 48, maxWidth: 400, width: '100%' }}>
                        <ChatMessage isBot message="Welcome to CENTERGY! 👋 I'm here to help you discover utility rebates and streamline your partnership onboarding. Shall we begin your discovery journey?" />
                    </div>
                </div>

                <div style={{ padding: 24 }}>
                    <button
                        onClick={() => setCurrentView('chat')}
                        disabled={isLoading}
                        style={{
                            width: '100%',
                            padding: '18px 32px',
                            background: isLoading
                                ? colors.lightGray
                                : `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                            color: isLoading ? colors.gray : colors.white,
                            border: 'none',
                            borderRadius: 50,
                            fontSize: 18,
                            fontWeight: 600,
                            cursor: isLoading ? 'wait' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 12,
                            boxShadow: isLoading ? 'none' : `0 8px 30px ${colors.vibrantLime}40`,
                            transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                            if (!isLoading) {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = `0 12px 40px ${colors.vibrantLime}50`;
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (!isLoading) {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = `0 8px 30px ${colors.vibrantLime}40`;
                            }
                        }}
                    >
                        {isLoading ? 'Loading Rebates...' : "Let's Get Started"}
                        {!isLoading && (
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" />
                            </svg>
                        )}
                    </button>
                    <p style={{ textAlign: 'center', color: colors.gray, fontSize: 13, marginTop: 16 }}>
                        ——— TRUSTED BY 500+ CONTRACTORS ———
                    </p>
                </div>
            </div>
        );
    }

    // Chat / Trade Selection
    if (currentView === 'chat') {
        return (
            <div style={{
                minHeight: '100vh',
                background: `linear-gradient(180deg, ${colors.offWhite} 0%, ${colors.white} 100%)`,
                display: 'flex',
                flexDirection: 'column',
                fontFamily: "'DM Sans', sans-serif",
            }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
                    <button
                        onClick={() => setCurrentView('welcome')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8 }}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.darkGray}>
                            <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
                        </svg>
                    </button>
                    <div style={{ textAlign: 'center' }}>
                        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Onboarding</h2>
                        <p style={{ margin: 0, fontSize: 12, color: colors.gray }}>STEP {chatStep + 1} OF 4</p>
                    </div>
                    <div style={{ width: 40 }} />
                </div>

                <ProgressBar steps={[1, 2, 3, 4]} currentStep={chatStep} />

                <div style={{ flex: 1, padding: 24, overflowY: 'auto' }} ref={chatContainerRef}>
                    {chatStep === 0 && (
                        <>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                                <div style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: '50%',
                                    border: `2px solid ${colors.vibrantLime}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}>
                                    <svg width="20" height="20" viewBox="0 0 20 20" fill={colors.vibrantLime}>
                                        <path d="M10 2L12 8H18L13 12L15 18L10 14L5 18L7 12L2 8H8L10 2Z" />
                                    </svg>
                                </div>
                                <span style={{ color: colors.vibrantLime, fontWeight: 600, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 }}>
                                    CENTERGY Bot
                                </span>
                            </div>

                            <div style={{
                                background: colors.white,
                                padding: 20,
                                borderRadius: '4px 20px 20px 20px',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                                marginBottom: 24,
                            }}>
                                <p style={{ margin: 0, fontSize: 18, fontWeight: 500, color: colors.darkGray, lineHeight: 1.5 }}>
                                    What type of contractor work do you specialize in?
                                </p>
                            </div>

                            <p style={{ color: colors.gray, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ width: 16, height: 16, borderRadius: '50%', border: `1px solid ${colors.gray}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>i</span>
                                You can select more than one category.
                            </p>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                                {trades.map(trade => (
                                    <Chip
                                        key={trade}
                                        label={trade}
                                        selected={userProfile.trades.includes(trade)}
                                        onClick={() => handleTradeSelect(trade)}
                                    />
                                ))}
                            </div>
                        </>
                    )}

                    {chatStep === 1 && (
                        <>
                            <ChatMessage isBot message="Great choices! Now, do you hold any of these certifications?" />
                            <p style={{ color: colors.gray, fontSize: 14, marginBottom: 16, marginLeft: 52 }}>
                                Select all that apply, or skip if none.
                            </p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginLeft: 52 }}>
                                {certifications.map(cert => (
                                    <Chip
                                        key={cert}
                                        label={cert}
                                        selected={userProfile.certifications.includes(cert)}
                                        onClick={() => handleCertificationSelect(cert)}
                                    />
                                ))}
                            </div>
                        </>
                    )}

                    {chatStep === 2 && (
                        <>
                            <ChatMessage isBot message="Where is your business primarily located?" />
                            <div style={{ marginLeft: 52, marginTop: 16 }}>
                                <select
                                    value={userProfile.state}
                                    onChange={(e) => setUserProfile(prev => ({ ...prev, state: e.target.value }))}
                                    style={{
                                        width: '100%',
                                        padding: '16px 20px',
                                        borderRadius: 12,
                                        border: `2px solid ${colors.vibrantLime}`,
                                        fontSize: 16,
                                        fontFamily: "'DM Sans', sans-serif",
                                        background: colors.white,
                                        cursor: 'pointer',
                                    }}
                                >
                                    <option value="">Select a state...</option>
                                    {states.map(state => (
                                        <option key={state} value={state}>{state}</option>
                                    ))}
                                </select>
                            </div>
                        </>
                    )}

                    {chatStep === 3 && (
                        <>
                            <ChatMessage isBot message="Last question! How would you describe your operation?" />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginLeft: 52, marginTop: 16 }}>
                                {businessSizes.map(size => (
                                    <Chip
                                        key={size}
                                        label={size}
                                        selected={userProfile.businessSize === size}
                                        onClick={() => setUserProfile(prev => ({ ...prev, businessSize: size }))}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>

                <div style={{ padding: 24 }}>
                    <button
                        onClick={() => {
                            if (chatStep < 3) {
                                setChatStep(prev => prev + 1);
                            } else {
                                setCurrentView('results');
                            }
                        }}
                        disabled={chatStep === 0 && userProfile.trades.length === 0}
                        style={{
                            width: '100%',
                            padding: '18px 32px',
                            background: (chatStep === 0 && userProfile.trades.length === 0)
                                ? '#E5E7EB'
                                : `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                            color: (chatStep === 0 && userProfile.trades.length === 0) ? colors.gray : colors.white,
                            border: 'none',
                            borderRadius: 50,
                            fontSize: 18,
                            fontWeight: 600,
                            cursor: (chatStep === 0 && userProfile.trades.length === 0) ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 12,
                        }}
                    >
                        {chatStep < 3 ? 'Continue' : 'Find My Rebates'}
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" />
                        </svg>
                    </button>
                </div>
            </div>
        );
    }

    // Results View
    if (currentView === 'results') {
        return (
            <div style={{
                minHeight: '100vh',
                background: colors.offWhite,
                fontFamily: "'DM Sans', sans-serif",
            }}>
                {/* Header */}
                <div style={{
                    background: colors.white,
                    padding: 16,
                    borderBottom: `1px solid ${colors.lightGray}`,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                        <button
                            onClick={() => { setChatStep(0); setCurrentView('chat'); }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8 }}
                        >
                            <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.darkGray}>
                                <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
                            </svg>
                        </button>
                        <div style={{ textAlign: 'center' }}>
                            <p style={{ margin: 0, fontSize: 11, color: colors.vibrantLime, fontWeight: 600, letterSpacing: 1 }}>CENTERGY</p>
                            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Rebate Results</h2>
                        </div>
                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8 }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.darkGray}>
                                <path d="M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z" />
                            </svg>
                        </button>
                    </div>

                    {/* Search */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        background: colors.lightGray,
                        borderRadius: 12,
                        padding: '12px 16px',
                        marginBottom: 16,
                    }}>
                        <svg width="20" height="20" viewBox="0 0 20 20" fill={colors.gray}>
                            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" />
                        </svg>
                        <input
                            type="text"
                            value={zipCode}
                            onChange={(e) => setZipCode(e.target.value)}
                            placeholder="Enter ZIP code"
                            style={{
                                flex: 1,
                                border: 'none',
                                background: 'transparent',
                                fontSize: 16,
                                fontFamily: "'DM Sans', sans-serif",
                                outline: 'none',
                            }}
                        />
                    </div>

                    {/* Filters */}
                    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8 }}>
                        <button style={{
                            padding: '8px 16px',
                            background: colors.vibrantLime,
                            color: colors.white,
                            border: 'none',
                            borderRadius: 20,
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                        }}>
                            Match Score
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                                <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="2" fill="none" />
                            </svg>
                        </button>
                        <button style={{
                            padding: '8px 16px',
                            background: colors.white,
                            color: colors.darkGray,
                            border: `1px solid ${colors.lightGray}`,
                            borderRadius: 20,
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                        }}>
                            Highest Amount
                        </button>
                        <button style={{
                            padding: '8px 16px',
                            background: colors.white,
                            color: colors.darkGray,
                            border: `1px solid ${colors.lightGray}`,
                            borderRadius: 20,
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                        }}>
                            Recent
                        </button>
                    </div>
                </div>

                {/* Results */}
                <div style={{ padding: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{filteredRebates.length} Rebates Found</h3>
                        <span style={{
                            width: 8,
                            height: 8,
                            background: colors.vibrantLime,
                            borderRadius: '50%',
                        }} />
                    </div>
                    <p style={{ margin: '0 0 20px', color: colors.gray, fontSize: 14 }}>
                        Active opportunities for your {userProfile.trades.join(' & ')} profile
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {filteredRebates.map(rebate => (
                            <RebateCard
                                key={rebate.rebate_id}
                                rebate={rebate}
                                onViewDetails={(r) => { setSelectedRebate(r); setCurrentView('partnership'); }}
                            />
                        ))}
                    </div>
                </div>

                {/* Bottom Nav */}
                <div style={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    background: colors.white,
                    borderTop: `1px solid ${colors.lightGray}`,
                    display: 'flex',
                    justifyContent: 'space-around',
                    padding: '12px 0',
                }}>
                    {[
                        { icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', label: 'Home' },
                        { icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z', label: 'Discover', active: true },
                        { icon: 'M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z', label: 'Saved' },
                        { icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z', label: 'Profile' },
                    ].map((item, idx) => (
                        <button
                            key={idx}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 4,
                                padding: 8,
                                position: 'relative',
                            }}
                        >
                            {item.active && (
                                <span style={{
                                    position: 'absolute',
                                    top: 0,
                                    right: '50%',
                                    transform: 'translateX(50%)',
                                    width: 8,
                                    height: 8,
                                    background: colors.vibrantLime,
                                    borderRadius: '50%',
                                }} />
                            )}
                            <svg width="24" height="24" viewBox="0 0 24 24" fill={item.active ? colors.vibrantLime : colors.gray}>
                                <path d={item.icon} />
                            </svg>
                            <span style={{ fontSize: 10, color: item.active ? colors.vibrantLime : colors.gray, fontWeight: 500 }}>
                                {item.label}
                            </span>
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    // Partnership Details View
    if (currentView === 'partnership' && selectedRebate) {
        return (
            <div style={{
                minHeight: '100vh',
                background: colors.white,
                fontFamily: "'DM Sans', sans-serif",
            }}>
                {/* Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 16,
                    borderBottom: `1px solid ${colors.lightGray}`,
                }}>
                    <button
                        onClick={() => setCurrentView('results')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8 }}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.darkGray}>
                            <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
                        </svg>
                    </button>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Partnership Details</h2>
                    <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8 }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.darkGray}>
                            <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
                        </svg>
                    </button>
                </div>

                <div style={{ padding: 20, overflowY: 'auto', paddingBottom: 120 }}>
                    {/* Program Header */}
                    <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
                        <div style={{
                            width: 80,
                            height: 80,
                            borderRadius: 12,
                            background: `linear-gradient(135deg, ${colors.lightGray}, ${colors.white})`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                        }}>
                            <svg width="40" height="40" viewBox="0 0 40 40" fill={colors.vibrantLime}>
                                <rect x="4" y="20" width="8" height="16" rx="2" />
                                <rect x="16" y="12" width="8" height="24" rx="2" />
                                <rect x="28" y="4" width="8" height="32" rx="2" />
                            </svg>
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                <span style={{
                                    padding: '4px 8px',
                                    background: `${colors.vibrantLime}20`,
                                    color: colors.darkGreen,
                                    borderRadius: 4,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                }}>
                                    Verified
                                </span>
                                <span style={{
                                    padding: '4px 8px',
                                    background: `${colors.goldenYellow}30`,
                                    color: '#92400E',
                                    borderRadius: 4,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                }}>
                                    Fast Track
                                </span>
                            </div>
                            <h3 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 600 }}>
                                {selectedRebate.program_name}
                            </h3>
                            <p style={{ margin: '0 0 4px', color: colors.vibrantLime, fontSize: 14, fontWeight: 500 }}>
                                BEMO Solutions Inc.
                            </p>
                            <p style={{ margin: 0, color: colors.gray, fontSize: 12 }}>
                                Program ID: #{selectedRebate.rebate_id}
                            </p>
                        </div>
                    </div>

                    {/* Payout Card */}
                    <div style={{
                        background: `linear-gradient(135deg, ${colors.offWhite}, ${colors.lightGray})`,
                        borderRadius: 16,
                        padding: 24,
                        marginBottom: 24,
                        position: 'relative',
                        overflow: 'hidden',
                    }}>
                        <div style={{
                            position: 'absolute',
                            right: -20,
                            top: -20,
                            width: 100,
                            height: 100,
                            background: `${colors.vibrantLime}10`,
                            borderRadius: '50%',
                        }} />
                        <p style={{
                            margin: '0 0 8px',
                            color: colors.vibrantLime,
                            fontSize: 12,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: 1,
                        }}>
                            Guaranteed Payout
                        </p>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                            <span style={{ fontSize: 14, color: colors.darkGray }}>$</span>
                            <span style={{ fontSize: 48, fontWeight: 800, color: colors.darkGray }}>
                                {selectedRebate.bemo_payout.toLocaleString()}
                            </span>
                            <span style={{ fontSize: 16, color: colors.gray }}>/unit</span>
                        </div>
                        <p style={{ margin: '8px 0 0', color: colors.gray, fontSize: 13 }}>
                            Paid within {selectedRebate.payment_timeline_days} hours of project approval
                        </p>
                    </div>

                    {/* Benefits */}
                    <div style={{ marginBottom: 24 }}>
                        <h4 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 600 }}>We Handle the Heavy Lifting</h4>
                        {[
                            { icon: '📄', title: 'Paperwork & Filing', desc: 'We manage all documentation and compliance hurdles.' },
                            { icon: '🏢', title: 'Utility Coordination', desc: 'Direct communication with utility providers on your behalf.' },
                            { icon: '💵', title: 'Instant Disbursement', desc: 'Funds deposited directly to your business account.' },
                        ].map((item, idx) => (
                            <div key={idx} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 16,
                                padding: '12px 0',
                                borderBottom: idx < 2 ? `1px solid ${colors.lightGray}` : 'none',
                            }}>
                                <div style={{
                                    width: 44,
                                    height: 44,
                                    background: `${colors.vibrantLime}15`,
                                    borderRadius: 10,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 20,
                                }}>
                                    {item.icon}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <p style={{ margin: 0, fontWeight: 600, fontSize: 15 }}>{item.title}</p>
                                    <p style={{ margin: '4px 0 0', color: colors.gray, fontSize: 13 }}>{item.desc}</p>
                                </div>
                                <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.vibrantLime}>
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                </svg>
                            </div>
                        ))}
                    </div>

                    {/* Requirements */}
                    <div style={{ marginBottom: 24 }}>
                        <h4 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 600 }}>What's Required From You</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            {[
                                { icon: '📸', title: 'Site Photos', desc: 'Before & After' },
                                { icon: '🔧', title: 'Equipment Specs', desc: 'Serial & Model No.' },
                                { icon: '✍️', title: 'Customer Sign-off', desc: 'Digital signature' },
                                { icon: '📋', title: 'License Proof', desc: 'State Certification' },
                            ].map((item, idx) => (
                                <div key={idx} style={{
                                    background: colors.lightGray,
                                    borderRadius: 12,
                                    padding: 16,
                                    textAlign: 'center',
                                }}>
                                    <span style={{ fontSize: 24 }}>{item.icon}</span>
                                    <p style={{ margin: '8px 0 4px', fontWeight: 600, fontSize: 14 }}>{item.title}</p>
                                    <p style={{ margin: 0, color: colors.gray, fontSize: 12 }}>{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <p style={{ textAlign: 'center', color: colors.gray, fontSize: 12, marginBottom: 16 }}>
                        By starting onboarding, you agree to BEMO's partnership terms and contractor agreement.
                    </p>
                </div>

                {/* Fixed CTA */}
                <div style={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: 20,
                    background: colors.white,
                    boxShadow: '0 -4px 20px rgba(0,0,0,0.1)',
                }}>
                    <button
                        onClick={() => setCurrentView('onboarding')}
                        style={{
                            width: '100%',
                            padding: '18px 32px',
                            background: `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                            color: colors.white,
                            border: 'none',
                            borderRadius: 50,
                            fontSize: 16,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 12,
                            boxShadow: `0 8px 30px ${colors.vibrantLime}40`,
                        }}
                    >
                        Get Qualified - Start Onboarding
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" />
                        </svg>
                    </button>
                </div>
            </div>
        );
    }

    // Onboarding Flow
    if (currentView === 'onboarding') {
        return (
            <div style={{
                minHeight: '100vh',
                background: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                position: 'relative',
            }}>
                {/* Save Progress Modal */}
                {showSaveModal && (
                    <div style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(0,0,0,0.5)',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                        zIndex: 100,
                    }}>
                        <div style={{
                            background: colors.white,
                            borderRadius: '24px 24px 0 0',
                            padding: 32,
                            width: '100%',
                            maxWidth: 480,
                            animation: 'slideUp 0.3s ease-out',
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <div style={{ width: 40, height: 4, background: colors.lightGray, borderRadius: 2, margin: '0 auto' }} />
                            </div>
                            <button
                                onClick={() => setShowSaveModal(false)}
                                style={{
                                    position: 'absolute',
                                    right: 24,
                                    top: 24,
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: 24,
                                    color: colors.gray,
                                }}
                            >
                                ×
                            </button>

                            <div style={{ textAlign: 'center', marginBottom: 24 }}>
                                <div style={{
                                    width: 64,
                                    height: 64,
                                    background: `${colors.freshGreen}20`,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    margin: '0 auto 16px',
                                }}>
                                    <span style={{ fontSize: 28 }}>⏸</span>
                                </div>
                                <h3 style={{ margin: '0 0 8px', fontSize: 24, fontWeight: 600 }}>Need to take a break?</h3>
                                <p style={{ margin: 0, color: colors.gray, lineHeight: 1.6 }}>
                                    No problem. Enter your email and we'll send you a secure link so you can pick up exactly where you left off later.
                                </p>
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Email Address</label>
                                <input
                                    type="email"
                                    placeholder="e.g., john@contracting.com"
                                    value={userProfile.email}
                                    onChange={(e) => setUserProfile(prev => ({ ...prev, email: e.target.value }))}
                                    style={{
                                        width: '100%',
                                        padding: '16px 20px',
                                        borderRadius: 12,
                                        border: `2px solid ${colors.lightGray}`,
                                        fontSize: 16,
                                        fontFamily: "'DM Sans', sans-serif",
                                        boxSizing: 'border-box',
                                    }}
                                />
                            </div>

                            <button
                                style={{
                                    width: '100%',
                                    padding: '16px 32px',
                                    background: `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                                    color: colors.white,
                                    border: 'none',
                                    borderRadius: 50,
                                    fontSize: 16,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    marginBottom: 12,
                                }}
                            >
                                Save & Email Me a Link
                            </button>
                            <button
                                onClick={() => setShowSaveModal(false)}
                                style={{
                                    width: '100%',
                                    padding: '16px 32px',
                                    background: 'transparent',
                                    color: colors.gray,
                                    border: 'none',
                                    borderRadius: 50,
                                    fontSize: 14,
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                }}
                            >
                                I'll keep going for now
                            </button>
                            <p style={{ textAlign: 'center', color: colors.gray, fontSize: 12, marginTop: 16 }}>
                                🔒 SECURE PROGRESS CLOUD SYNC
                            </p>
                        </div>
                        <style>{`
              @keyframes slideUp {
                from { transform: translateY(100%); }
                to { transform: translateY(0); }
              }
            `}</style>
                    </div>
                )}

                {/* Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 16,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                            width: 32,
                            height: 32,
                            background: `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                            borderRadius: 8,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill={colors.white}>
                                <path d="M8 1L10 6H15L11 9L13 15L8 11L3 15L5 9L1 6H6L8 1Z" />
                            </svg>
                        </div>
                        <span style={{ color: colors.vibrantLime, fontWeight: 700, fontSize: 16 }}>CENTERGY</span>
                    </div>
                    <button
                        onClick={() => setCurrentView('partnership')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 24, color: colors.gray }}
                    >
                        ×
                    </button>
                </div>

                {/* Progress */}
                <div style={{ padding: '0 20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: colors.gray, textTransform: 'uppercase', letterSpacing: 1 }}>
                            STEP {onboardingStep + 1}: {onboardingStep === 0 ? 'INSURANCE' : 'DOCUMENTS'}
                        </p>
                        <p style={{ margin: 0, fontSize: 12, color: colors.gray }}>{onboardingStep + 1} of 4</p>
                    </div>
                    <div style={{
                        height: 6,
                        background: colors.lightGray,
                        borderRadius: 3,
                        overflow: 'hidden',
                    }}>
                        <div style={{
                            height: '100%',
                            width: `${((onboardingStep + 1) / 4) * 100}%`,
                            background: `linear-gradient(90deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                            borderRadius: 3,
                            transition: 'width 0.3s ease',
                        }} />
                    </div>
                </div>

                {/* Content */}
                <div style={{ padding: 20, overflowY: 'auto', paddingBottom: 100 }}>
                    {onboardingStep === 0 && (
                        <>
                            <h2 style={{ margin: '24px 0 8px', fontSize: 28, fontWeight: 700 }}>Insurance Options</h2>
                            <p style={{ margin: '0 0 24px', color: colors.gray, lineHeight: 1.6 }}>
                                Choose how you'd like to manage your coverage for rebate projects with BEMO Solutions.
                            </p>

                            {/* Option A - Submit Existing */}
                            <div
                                onClick={() => setInsuranceOption('existing')}
                                style={{
                                    background: colors.white,
                                    border: `2px solid ${insuranceOption === 'existing' ? colors.vibrantLime : colors.lightGray}`,
                                    borderRadius: 16,
                                    padding: 20,
                                    marginBottom: 16,
                                    cursor: 'pointer',
                                    transition: 'border-color 0.2s ease',
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600 }}>Submit Existing Insurance</h3>
                                        <p style={{ margin: 0, color: colors.gray, fontSize: 14, lineHeight: 1.5 }}>
                                            Already covered? Upload your Certificate of Insurance (COI) for verification.
                                        </p>
                                    </div>
                                    <div style={{
                                        width: 48,
                                        height: 48,
                                        background: colors.lightGray,
                                        borderRadius: 12,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.gray}>
                                            <path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z" />
                                        </svg>
                                    </div>
                                </div>
                                <button style={{
                                    marginTop: 16,
                                    padding: '12px 24px',
                                    background: colors.lightGray,
                                    color: colors.darkGray,
                                    border: 'none',
                                    borderRadius: 8,
                                    fontSize: 14,
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                }}>
                                    Upload Document
                                </button>
                            </div>

                            {/* Option B - Per-Job */}
                            <div
                                onClick={() => setInsuranceOption('per-job')}
                                style={{
                                    background: colors.white,
                                    border: `2px solid ${insuranceOption === 'per-job' ? colors.vibrantLime : colors.vibrantLime}`,
                                    borderRadius: 16,
                                    padding: 20,
                                    marginBottom: 16,
                                    cursor: 'pointer',
                                    position: 'relative',
                                    overflow: 'hidden',
                                }}
                            >
                                <span style={{
                                    position: 'absolute',
                                    top: 12,
                                    left: 12,
                                    padding: '4px 10px',
                                    background: colors.vibrantLime,
                                    color: colors.white,
                                    borderRadius: 4,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                }}>
                                    Recommended
                                </span>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 24 }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600 }}>Per-Job Insurance</h3>
                                        <p style={{ margin: '0 0 16px', color: colors.gray, fontSize: 14, lineHeight: 1.5 }}>
                                            Pay only for what you install. Instant approval for every project.
                                        </p>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                                            <span style={{ fontSize: 32, fontWeight: 800, color: colors.vibrantLime }}>$60</span>
                                            <span style={{ fontSize: 14, color: colors.gray }}>/ WINDOW</span>
                                        </div>
                                    </div>
                                    <div style={{
                                        width: 64,
                                        height: 64,
                                        background: `linear-gradient(135deg, ${colors.vibrantLime}20, ${colors.freshGreen}20)`,
                                        borderRadius: 16,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}>
                                        <svg width="32" height="32" viewBox="0 0 32 32" fill={colors.vibrantLime}>
                                            <path d="M16 4L20 14H30L22 20L26 30L16 22L6 30L10 20L2 14H12L16 4Z" />
                                        </svg>
                                    </div>
                                </div>
                                <button style={{
                                    marginTop: 16,
                                    padding: '14px 28px',
                                    background: colors.vibrantLime,
                                    color: colors.white,
                                    border: 'none',
                                    borderRadius: 8,
                                    fontSize: 14,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}>
                                    Select & Continue
                                </button>
                            </div>

                            {/* Option C - Get Quote */}
                            <div
                                onClick={() => setInsuranceOption('quote')}
                                style={{
                                    background: colors.white,
                                    border: `2px solid ${insuranceOption === 'quote' ? colors.vibrantLime : colors.lightGray}`,
                                    borderRadius: 16,
                                    padding: 20,
                                    cursor: 'pointer',
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600 }}>Get a Full Quote</h3>
                                        <p style={{ margin: 0, color: colors.gray, fontSize: 14, lineHeight: 1.5 }}>
                                            Looking for annual comprehensive coverage for all operations?
                                        </p>
                                    </div>
                                    <div style={{
                                        width: 48,
                                        height: 48,
                                        background: colors.lightGray,
                                        borderRadius: 12,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}>
                                        <span style={{ fontSize: 20 }}>💼</span>
                                    </div>
                                </div>
                                <button style={{
                                    marginTop: 16,
                                    padding: '12px 24px',
                                    background: colors.lightGray,
                                    color: colors.darkGray,
                                    border: 'none',
                                    borderRadius: 8,
                                    fontSize: 14,
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                }}>
                                    Request Quote
                                </button>
                            </div>
                        </>
                    )}

                    {onboardingStep === 1 && (
                        <>
                            <h2 style={{ margin: '24px 0 8px', fontSize: 28, fontWeight: 700 }}>Partnership Documents</h2>
                            <p style={{ margin: '0 0 24px', color: colors.gray, lineHeight: 1.6 }}>
                                Please review and sign the following agreements to finalize your partnership with BEMO Solutions.
                            </p>

                            {/* Document List */}
                            {[
                                { title: 'Subcontractor Agreement', desc: 'Legal terms and conditions', signed: true },
                                { title: 'IRS Form W-9', desc: 'Taxpayer identification', signed: false },
                            ].map((doc, idx) => (
                                <div key={idx} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 16,
                                    padding: 16,
                                    background: colors.lightGray,
                                    borderRadius: 12,
                                    marginBottom: 12,
                                }}>
                                    <div style={{
                                        width: 48,
                                        height: 48,
                                        background: colors.white,
                                        borderRadius: 10,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.vibrantLime}>
                                            <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z" />
                                        </svg>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <p style={{ margin: 0, fontWeight: 600, fontSize: 15 }}>{doc.title}</p>
                                        <p style={{ margin: '4px 0 0', color: colors.gray, fontSize: 13 }}>{doc.desc}</p>
                                    </div>
                                    {doc.signed ? (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill={colors.vibrantLime}>
                                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                        </svg>
                                    ) : (
                                        <div style={{
                                            width: 24,
                                            height: 24,
                                            borderRadius: '50%',
                                            border: `2px solid ${colors.lightGray}`,
                                        }} />
                                    )}
                                </div>
                            ))}

                            {/* Adobe Sign Embed Placeholder */}
                            {/* Adobe Sign Embed */}
                            {showSignWidget ? (
                                <AdobeSignWidget />
                            ) : (
                                <div style={{
                                    border: `2px dashed ${colors.lightGray}`,
                                    borderRadius: 16,
                                    padding: 40,
                                    textAlign: 'center',
                                    marginTop: 24,
                                    background: '#F9FAFB',
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 16 }}>
                                        <span style={{ width: 8, height: 8, background: '#EF4444', borderRadius: '50%' }} />
                                        <span style={{ width: 8, height: 8, background: colors.goldenYellow, borderRadius: '50%' }} />
                                        <span style={{ width: 8, height: 8, background: colors.vibrantLime, borderRadius: '50%' }} />
                                    </div>
                                    <p style={{ color: colors.gray, fontSize: 12, marginBottom: 16, fontWeight: 600 }}>SECURE DOCUMENT SIGNING</p>

                                    <div style={{
                                        width: 64,
                                        height: 64,
                                        background: colors.white,
                                        borderRadius: 16,
                                        margin: '0 auto 24px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                                    }}>
                                        <svg width="32" height="32" viewBox="0 0 24 24" fill={colors.vibrantLime}>
                                            <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z" />
                                        </svg>
                                    </div>

                                    <button
                                        onClick={() => setShowSignWidget(true)}
                                        style={{
                                            background: colors.vibrantLime,
                                            color: colors.white,
                                            border: 'none',
                                            borderRadius: 50,
                                            padding: '14px 32px',
                                            fontSize: 16,
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 8,
                                            boxShadow: '0 4px 12px rgba(149, 217, 4, 0.3)',
                                            transition: 'transform 0.2s ease',
                                        }}
                                        onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                                        onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                                    >
                                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                                        </svg>
                                        Review & Sign Document
                                    </button>
                                    <p style={{ marginTop: 16, fontSize: 13, color: colors.gray }}>
                                        Powered by Adobe Acrobat Sign
                                    </p>
                                </div>
                            )}

                            <p style={{ textAlign: 'center', color: colors.gray, fontSize: 12, marginTop: 16 }}>
                                Please do not close this window or navigate away until the verification process is complete.
                            </p>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div style={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: 20,
                    background: colors.white,
                    boxShadow: '0 -4px 20px rgba(0,0,0,0.1)',
                }}>
                    {onboardingStep === 0 && (
                        <button
                            onClick={() => setShowSaveModal(true)}
                            style={{
                                width: '100%',
                                padding: '14px 32px',
                                background: 'transparent',
                                color: colors.darkGray,
                                border: `2px solid ${colors.lightGray}`,
                                borderRadius: 50,
                                fontSize: 14,
                                fontWeight: 500,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                                marginBottom: 12,
                            }}
                        >
                            <span>💾</span> Save Progress
                        </button>
                    )}
                    <button
                        onClick={() => {
                            if (onboardingStep < 1) {
                                setOnboardingStep(1);
                            } else {
                                setShowConfetti(true);
                                setCurrentView('complete');
                            }
                        }}
                        disabled={onboardingStep === 0 && !insuranceOption}
                        style={{
                            width: '100%',
                            padding: '18px 32px',
                            background: (onboardingStep === 0 && !insuranceOption)
                                ? '#E5E7EB'
                                : `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                            color: (onboardingStep === 0 && !insuranceOption) ? colors.gray : colors.white,
                            border: 'none',
                            borderRadius: 50,
                            fontSize: 16,
                            fontWeight: 600,
                            cursor: (onboardingStep === 0 && !insuranceOption) ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {onboardingStep === 1 ? 'Submit All Documents' : 'Continue'}
                    </button>
                    {onboardingStep === 1 && (
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 16 }}>
                            <button style={{ background: 'none', border: 'none', color: colors.gray, fontSize: 13, cursor: 'pointer' }}>
                                Contact Support
                            </button>
                            <span style={{ color: colors.lightGray }}>|</span>
                            <button style={{ background: 'none', border: 'none', color: colors.gray, fontSize: 13, cursor: 'pointer' }}>
                                Privacy Policy
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // Completion Screen
    if (currentView === 'complete') {
        return (
            <div style={{
                minHeight: '100vh',
                background: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                display: 'flex',
                flexDirection: 'column',
            }}>
                <Confetti active={showConfetti} />

                {/* Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 16,
                }}>
                    <span style={{ fontSize: 24 }}>🎉</span>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Onboarding Complete</h2>
                    <div style={{ width: 24 }} />
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                    {/* Celebration animation */}
                    <div style={{ position: 'relative', marginBottom: 32 }}>
                        {/* Decorative dots */}
                        {[...Array(8)].map((_, i) => (
                            <div
                                key={i}
                                style={{
                                    position: 'absolute',
                                    width: 8 + Math.random() * 8,
                                    height: 8 + Math.random() * 8,
                                    background: [colors.vibrantLime, colors.freshGreen, colors.brightYellow, colors.goldenYellow][i % 4],
                                    borderRadius: '50%',
                                    top: `${10 + Math.random() * 80}%`,
                                    left: `${10 + Math.random() * 80}%`,
                                    opacity: 0.6,
                                    animation: `float ${2 + Math.random()}s ease-in-out infinite`,
                                    animationDelay: `${Math.random()}s`,
                                }}
                            />
                        ))}
                        <AnimatedCheckmark size={140} />
                    </div>

                    <h1 style={{
                        fontSize: 32,
                        fontWeight: 800,
                        margin: '0 0 16px',
                        textAlign: 'center',
                    }}>
                        CONGRATULATIONS!
                    </h1>
                    <p style={{
                        margin: '0 0 32px',
                        color: colors.gray,
                        fontSize: 16,
                        textAlign: 'center',
                        maxWidth: 320,
                        lineHeight: 1.6,
                    }}>
                        You're all set to start saving with CENTERGY. Your partnership as a contractor is now active.
                    </p>

                    {/* What's Next Card */}
                    <div style={{
                        background: colors.lightGray,
                        borderRadius: 20,
                        padding: 24,
                        width: '100%',
                        maxWidth: 360,
                    }}>
                        <h3 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 600 }}>What happens next?</h3>

                        {[
                            { icon: '✓', title: 'Profile Review', desc: 'Our team reviews your credentials (usually within 24 hours).', color: colors.vibrantLime },
                            { icon: '🔍', title: 'Start Browsing', desc: 'You can start browsing and saving rebates immediately.', color: colors.goldenYellow },
                        ].map((item, idx) => (
                            <div key={idx} style={{
                                display: 'flex',
                                gap: 16,
                                marginBottom: idx < 1 ? 20 : 0,
                            }}>
                                <div style={{
                                    width: 36,
                                    height: 36,
                                    background: `${item.color}20`,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}>
                                    <span style={{ color: item.color, fontWeight: 700 }}>{item.icon}</span>
                                </div>
                                <div>
                                    <p style={{ margin: 0, fontWeight: 600, fontSize: 15 }}>{item.title}</p>
                                    <p style={{ margin: '4px 0 0', color: colors.gray, fontSize: 13, lineHeight: 1.5 }}>{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* CTAs */}
                <div style={{ padding: 24 }}>
                    <button
                        onClick={() => {
                            setCurrentView('results');
                            setShowConfetti(false);
                        }}
                        style={{
                            width: '100%',
                            padding: '18px 32px',
                            background: `linear-gradient(135deg, ${colors.vibrantLime}, ${colors.freshGreen})`,
                            color: colors.white,
                            border: 'none',
                            borderRadius: 50,
                            fontSize: 16,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 12,
                            marginBottom: 12,
                        }}
                    >
                        Return to Dashboard
                        <span>🏠</span>
                    </button>
                    <button
                        onClick={() => {
                            setCurrentView('results');
                            setShowConfetti(false);
                        }}
                        style={{
                            width: '100%',
                            padding: '16px 32px',
                            background: 'transparent',
                            color: colors.darkGray,
                            border: `2px solid ${colors.lightGray}`,
                            borderRadius: 50,
                            fontSize: 14,
                            fontWeight: 500,
                            cursor: 'pointer',
                        }}
                    >
                        Browse More Rebates
                    </button>

                    <div style={{ textAlign: 'center', marginTop: 24 }}>
                        <p style={{ color: colors.gray, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>POWERED BY</p>
                        <p style={{ color: colors.darkGray, fontSize: 14, fontWeight: 600, margin: '4px 0 0' }}>
                            <span style={{
                                display: 'inline-block',
                                width: 16,
                                height: 16,
                                background: colors.vibrantLime,
                                borderRadius: 4,
                                marginRight: 6,
                                verticalAlign: 'middle',
                            }}>B</span>
                            BEMO SOLUTIONS INC.
                        </p>
                    </div>
                </div>

                <style>{`
          @keyframes float {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
        `}</style>
            </div>
        );
    }

    // Fallback for Debugging
    return (
        <div style={{ padding: 50, textAlign: 'center' }}>
            <h1>DEBUG: View Not Found</h1>
            <p>Current View: {currentView}</p>
            <p>Rebates Loaded: {rebates.length}</p>
            <p>Search Zip: {zipCode}</p>
        </div>
    );
}

export default function AppWithBoundary() {
    return (
        <ErrorBoundary>
            <CentergyApp />
        </ErrorBoundary>
    );
}


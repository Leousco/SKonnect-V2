<?php
if (session_status() === PHP_SESSION_NONE) session_start();




header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

if (!empty($_SESSION['user_id'])) {
    $roleRedirects = [
        'resident'   => '../portal/dashboard.php',
        'moderator'  => '../management/moderator/mod_dashboard.php',
        'sk_officer' => '../management/officer/officer_dashboard.php',
        'admin'      => '../management/admin/admin_dashboard.php',
    ];
    $redirect = $roleRedirects[$_SESSION['user_role'] ?? ''] ?? $roleRedirects['resident'];
    header('Location: ' . $redirect);
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | Home</title>

    <script>document.documentElement.classList.add('js');</script>

    <link
        rel="preload"
        as="image"
        href="../../assets/img/home-hero/7.jpg"
        imagesrcset="../../assets/img/home-hero/7-1280.jpg 1280w, ../../assets/img/home-hero/7.jpg 1920w"
        imagesizes="100vw"
        fetchpriority="high"
    >

    <link rel="stylesheet" href="../../styles/global.css">
    <link rel="stylesheet" href="../../styles/public/main.css">
    <link rel="stylesheet" href="../../styles/public/header.css">
    <link rel="stylesheet" href="../../styles/public/footer.css">
    <link rel="icon" type="image/svg+xml" href="../../assets/img/favicon.svg">
</head>
<body class="public-home">

<?php include __DIR__ . '/../../components/public/navbar.php'; ?>

<main>

    <!-- HERO -->
    <section class="hero">
        <div class="hero-slideshow" id="heroSlideshow" aria-hidden="true">
            <img
                src="../../assets/img/home-hero/7.jpg"
                srcset="../../assets/img/home-hero/7-1280.jpg 1280w, ../../assets/img/home-hero/7.jpg 1920w"
                sizes="100vw"
                alt="" class="is-active" loading="eager" fetchpriority="high" decoding="async"
            >
            <img
                src="../../assets/img/home-hero/3.jpg"
                srcset="../../assets/img/home-hero/3-1280.jpg 1280w, ../../assets/img/home-hero/3.jpg 1920w"
                sizes="100vw"
                alt="" loading="eager" fetchpriority="low" decoding="async"
            >
            <img
                src="../../assets/img/home-hero/1.jpg"
                srcset="../../assets/img/home-hero/1-1280.jpg 1280w, ../../assets/img/home-hero/1.jpg 1920w"
                sizes="100vw"
                alt="" loading="eager" fetchpriority="low" decoding="async"
            >
            <img
                src="../../assets/img/home-hero/5.jpg"
                srcset="../../assets/img/home-hero/5-1280.jpg 1280w, ../../assets/img/home-hero/5.jpg 1920w"
                sizes="100vw"
                alt="" loading="eager" fetchpriority="low" decoding="async"
            >
            <img
                src="../../assets/img/home-hero/2.jpg"
                srcset="../../assets/img/home-hero/2-1280.jpg 1280w, ../../assets/img/home-hero/2.jpg 1920w"
                sizes="100vw"
                alt="" loading="eager" fetchpriority="low" decoding="async"
            >
            <img
                src="../../assets/img/home-hero/6.jpg"
                srcset="../../assets/img/home-hero/6-1280.jpg 1280w, ../../assets/img/home-hero/6.jpg 1920w"
                sizes="100vw"
                alt="" loading="eager" fetchpriority="low" decoding="async"
            >
            <img
                src="../../assets/img/home-hero/4.jpg"
                srcset="../../assets/img/home-hero/4-1280.jpg 1280w, ../../assets/img/home-hero/4.jpg 1920w"
                sizes="100vw"
                alt="" loading="eager" fetchpriority="low" decoding="async"
            >
        </div>

        <div class="container hero-inner">
            <div class="hero-content">
                <p class="eyebrow hero-eyebrow">Sangguniang Kabataan of Barangay Sauyo</p>

                <h1>Services and updates from your SK, in one place</h1>

                <p class="hero-description">
                    SKonnect is the official platform of the Sangguniang Kabataan of Barangay Sauyo.
                    Read announcements, apply for services, and take part in community discussions.
                </p>

                <div class="hero-actions">
                    <a href="../auth/register.php" class="btn btn-primary">Create an account</a>
                    <a href="announcements.php" class="btn btn-secondary">View announcements</a>
                </div>
            </div>
        </div>
    </section>

    <!-- KAYA -->
    <section class="kaya">
        <div class="container kaya-grid">
            <div class="kaya-copy reveal reveal-left">
                <p class="eyebrow">Meet Kaya</p>
                <h2>Questions about the portal? Ask Kaya</h2>
                <p class="kaya-intro">
                    Kaya is the SKonnect assistant. It answers in English or Tagalog using the portal's
                    announcements, events and services, and passes anything it cannot answer to the SK officials.
                </p>

                <ul class="kaya-features">
                    <li class="kaya-feature">
                        <span class="kaya-feature-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="m10.5 21 5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 0 1 6-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 0 1-3.827-5.802" />
                            </svg>
                        </span>
                        <div>
                            <h3>English and Tagalog</h3>
                            <p>Ask in the language you are most comfortable with.</p>
                        </div>
                    </li>

                    <li class="kaya-feature">
                        <span class="kaya-feature-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                            </svg>
                        </span>
                        <div>
                            <h3>Answers from the portal</h3>
                            <p>Kaya replies only from current portal information and answers approved by the SK.</p>
                        </div>
                    </li>

                    <li class="kaya-feature">
                        <span class="kaya-feature-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.126A59.768 59.768 0 0 1 21.485 12 59.77 59.77 0 0 1 3.27 20.876L5.999 12Zm0 0h7.5" />
                            </svg>
                        </span>
                        <div>
                            <h3>Forwarded to the SK</h3>
                            <p>Questions it cannot answer go to the officials, and their reply helps the next person who asks.</p>
                        </div>
                    </li>
                </ul>

                <div class="kaya-cta">
                    <a href="../auth/login.php" class="btn btn-primary btn-small">
                        Log in to ask Kaya
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                    </a>
                    <span class="kaya-cta-note">Available to registered residents</span>
                </div>
            </div>

            <div class="kaya-chat reveal reveal-right" aria-label="Preview of a conversation with Kaya">
                <header class="kaya-chat-head">
                    <img src="../../assets/img/kaya-icon.svg" alt="">
                    <div>
                        <strong>Kaya</strong>
                        <span class="kaya-chat-status">Online · usually replies right away</span>
                    </div>
                </header>

                <div class="kaya-chat-body">
                    <p class="kaya-msg kaya-msg-user">Is the Medical Assistance Program open?</p>

                    <p class="kaya-msg kaya-msg-bot">
                        It is listed as available. Open the Services page, select Apply, and follow your request
                        under My Requests.
                    </p>

                    <p class="kaya-msg kaya-msg-user">Paano ako mag-a-apply?</p>

                    <p class="kaya-msg kaya-msg-bot">
                        Piliin ang serbisyo sa Services page. I-click ang Apply, sagutan ang request form.
                        Masusubaybayan mo ang request mo sa My Requests.
                    </p>

                    <p class="kaya-msg kaya-msg-user">Who is the SK chairperson?</p>

                    <div class="kaya-msg kaya-msg-bot kaya-msg-note">
                        <p>I could not find that in the portal yet.</p>
                        <div class="kaya-note">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                            <span>Your question was forwarded to the SK officials. You will be notified when there is an answer.</span>
                        </div>
                    </div>
                </div>

                <div class="kaya-compose">
                    <input type="text" placeholder="Ask about services, requirements or events" aria-label="Ask Kaya a question" readonly>
                    <button type="button" aria-label="Send message" tabindex="-1">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.126A59.768 59.768 0 0 1 21.485 12 59.77 59.77 0 0 1 3.27 20.876L5.999 12Zm0 0h7.5" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    </section>

    <!-- STATS -->
    <section class="stats" aria-label="SKonnect at a glance">
        <div class="container stats-grid">
            <div class="stat reveal">
                <span class="stat-value counter" data-target="1200" data-suffix="+">1,200+</span>
                <span class="stat-label">Registered youth</span>
            </div>
            <div class="stat reveal" style="--reveal-delay: 80ms">
                <span class="stat-value counter" data-target="35" data-suffix="+">35+</span>
                <span class="stat-label">Active programs</span>
            </div>
            <div class="stat reveal" style="--reveal-delay: 160ms">
                <span class="stat-value counter" data-target="280" data-suffix="+">280+</span>
                <span class="stat-label">Requests processed</span>
            </div>
        </div>
    </section>

    <!-- SERVICES -->
    <section class="services-overview">
        <div class="container services-grid">
            <div class="services-copy reveal reveal-left">
                <p class="eyebrow">Services</p>
                <h2>What you can do on SKonnect</h2>
                <p>
                    Apply online, follow your request, and keep up with what is happening in the barangay.
                </p>
                <a class="text-link" href="services.php">
                    Browse services
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                </a>
            </div>

            <ul class="service-list">
                <li class="service-item reveal" style="--reveal-delay: 60ms">
                    <a href="community.php">
                        <span class="service-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 0 1 1.037-.443 48.282 48.282 0 0 0 5.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
                            </svg>
                        </span>
                        <div class="service-text">
                            <h3>Join the community feed</h3>
                            <p>Share ideas, concerns and questions with other residents and the SK.</p>
                        </div>
                        <span class="service-arrow" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                            </svg>
                        </span>
                    </a>
                </li>

                <li class="service-item reveal" style="--reveal-delay: 120ms">
                    <a href="services.php">
                        <span class="service-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                            </svg>
                        </span>
                        <div class="service-text">
                            <h3>Apply for services</h3>
                            <p>Choose a service, complete the request form and submit your details.</p>
                        </div>
                        <span class="service-arrow" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                            </svg>
                        </span>
                    </a>
                </li>

                <li class="service-item reveal" style="--reveal-delay: 180ms">
                    <a href="../auth/login.php">
                        <span class="service-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                        </span>
                        <div class="service-text">
                            <h3>Track your requests</h3>
                            <p>See where a request stands and what needs to happen next.</p>
                        </div>
                        <span class="service-arrow" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                            </svg>
                        </span>
                    </a>
                </li>
            </ul>
        </div>
    </section>

    <!-- PROGRAMS -->
    <section class="programs">
        <div class="container">
            <div class="section-head reveal">
                <h2>Ongoing youth programs</h2>
                <a class="text-link" href="services.php">
                    All services
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                </a>
            </div>

            <div class="program-grid">
                <article class="program-card reveal">
                    <span class="status status-open"><span class="dot" aria-hidden="true"></span>Open</span>
                    <h3>Educational Assistance 2026</h3>
                    <p>Financial aid for deserving students in Barangay Sauyo.</p>
                    <a class="text-link" href="services.php">
                        Learn more
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                    </a>
                </article>

                <article class="program-card reveal" style="--reveal-delay: 80ms">
                    <span class="status status-open"><span class="dot" aria-hidden="true"></span>Available</span>
                    <h3>Medical Assistance Program</h3>
                    <p>Support for youth with medical emergencies and needs.</p>
                    <a class="text-link" href="services.php">
                        Learn more
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                    </a>
                </article>

                <article class="program-card reveal" style="--reveal-delay: 160ms">
                    <span class="status status-ongoing"><span class="dot" aria-hidden="true"></span>Ongoing</span>
                    <h3>Sports Development League</h3>
                    <p>Promoting physical wellness and youth engagement.</p>
                    <a class="text-link" href="services.php">
                        Learn more
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                    </a>
                </article>
            </div>
        </div>
    </section>

    <!-- ABOUT -->
    <section class="about">
        <div class="container about-grid">
            <div class="about-copy reveal reveal-left">
                <p class="eyebrow">About SKonnect</p>
                <h2>A bridge between the youth and the SK</h2>
            </div>

            <div class="about-text reveal reveal-right">
                <p>
                    SKonnect is Barangay Sauyo's digital platform designed to bridge the gap between the youth
                    and the Sangguniang Kabataan. We are committed to transparent governance, accessible services
                    and active youth participation in community development.
                </p>
                <p>
                    Through this platform, you can access SK services, stay informed about youth programs and
                    take part in shaping the future of our barangay.
                </p>
            </div>
        </div>
    </section>

    <!-- CTA -->
    <section class="cta">
        <div class="container">
            <div class="cta-card reveal">
                <div class="cta-copy">
                    <h2>Be part of the change</h2>
                    <p>Join SKonnect and take part in shaping the future of Barangay Sauyo.</p>
                </div>
                <div class="cta-actions">
                    <a href="../auth/register.php" class="btn btn-gold">Create an account</a>
                    <a href="../auth/login.php" class="btn btn-outline-light">Log in</a>
                </div>
            </div>
        </div>
    </section>

    <!-- VISIT -->
    <section class="contact-preview">
        <div class="container">
            <div class="contact-heading reveal">
                <p class="eyebrow">Visit us</p>
                <h2>Visit the SK office</h2>
            </div>

            <div class="contact-grid">
                <div class="contact-card reveal reveal-left">
                    <div class="contact-item">
                        <span class="contact-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                                <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                            </svg>
                        </span>
                        <div>
                            <span class="contact-label">Address</span>
                            <p>Barangay Sauyo Hall, Quezon City</p>
                        </div>
                    </div>

                    <div class="contact-item">
                        <span class="contact-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
                            </svg>
                        </span>
                        <div>
                            <span class="contact-label">Email</span>
                            <p>sksauyo@gmail.com</p>
                        </div>
                    </div>

                    <div class="contact-item">
                        <span class="contact-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                        </span>
                        <div>
                            <span class="contact-label">Office hours</span>
                            <p>8:00 AM &ndash; 5:00 PM</p>
                        </div>
                    </div>

                    <a class="btn btn-secondary btn-block" href="https://www.google.com/maps/dir/?api=1&amp;destination=Barangay+Sauyo+Hall,+Quezon+City" target="_blank" rel="noopener">
                        Get directions
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                    </a>
                </div>

                <div class="map-embed reveal reveal-right">
                    <div class="map-card">
                        <strong>Barangay Sauyo Hall</strong>
                        <span>Barangay Sauyo, Novaliches, Quezon City</span>
                        <a href="https://www.google.com/maps?q=Barangay+Sauyo+Hall,+Quezon+City" target="_blank" rel="noopener">Open in Google Maps</a>
                    </div>

                    <iframe
                        src="https://www.google.com/maps?q=Barangay+Sauyo+Hall,+Sauyo,+Novaliches,+Quezon+City&output=embed"
                        width="100%"
                        height="100%"
                        style="border:0;"
                        allowfullscreen=""
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade"
                        title="Barangay Sauyo Hall Location">
                    </iframe>
                </div>
            </div>
        </div>
    </section>
</main>

<?php include __DIR__ . '/../../components/public/footer.php'; ?>

<script src="../../scripts/public/main.js"></script>
</body>
</html>

// Main Application JavaScript for EventManager

// Application State
const App = {
    // Initialize application
    init() {
        this.setupEventListeners();
        this.loadStats();
        this.loadEvents();
        this.initializeAnimations();
    },

    // Setup event listeners
    setupEventListeners() {
        // Navigation toggle for mobile
        const navToggle = document.getElementById('nav-toggle');
        const navMenu = document.getElementById('nav-menu');
        
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', () => {
                navToggle.classList.toggle('active');
                navMenu.classList.toggle('active');
            });

            // Close menu when clicking on links
            navMenu.addEventListener('click', (e) => {
                if (e.target.classList.contains('nav-link')) {
                    navToggle.classList.remove('active');
                    navMenu.classList.remove('active');
                }
            });
        }

        // Smooth scrolling for navigation links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(anchor.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        // Event filters
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filterEvents(btn.dataset.filter);
            });
        });

        // Scroll effects
        window.addEventListener('scroll', Utils.throttle(() => {
            this.handleScroll();
        }, 100));

        // Window resize
        window.addEventListener('resize', Utils.debounce(() => {
            this.handleResize();
        }, 250));
    },

    // Load and display statistics
    loadStats() {
        const events = Storage.get('events', []);
        const registrations = Storage.get('registrations', []);
        const certificates = Storage.get('certificates', []);

        this.animateCounter('total-events', events.length);
        this.animateCounter('total-registrations', registrations.length);
        this.animateCounter('total-certificates', certificates.length);
    },

    // Animate counter numbers
    animateCounter(elementId, targetValue, duration = 2000) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const startValue = 0;
        const increment = targetValue / (duration / 16);
        let currentValue = startValue;

        const timer = setInterval(() => {
            currentValue += increment;
            if (currentValue >= targetValue) {
                currentValue = targetValue;
                clearInterval(timer);
            }
            element.textContent = Math.floor(currentValue);
        }, 16);
    },

    // Load and display events
    loadEvents() {
        const events = Storage.get('events', []);
        const eventsGrid = document.getElementById('events-grid');
        const eventsEmpty = document.getElementById('events-empty');

        if (!eventsGrid) return;

        if (events.length === 0) {
            eventsGrid.style.display = 'none';
            if (eventsEmpty) eventsEmpty.style.display = 'block';
            return;
        }

        eventsGrid.style.display = 'grid';
        if (eventsEmpty) eventsEmpty.style.display = 'none';
        this.displayEvents(events);
    },

    // Display events in the grid
    displayEvents(events) {
        const eventsGrid = document.getElementById('events-grid');
        const eventsEmpty = document.getElementById('events-empty');

        if (!eventsGrid) return;

        if (events.length === 0) {
            eventsGrid.style.display = 'none';
            if (eventsEmpty) eventsEmpty.style.display = 'block';
            return;
        }

        eventsGrid.style.display = 'grid';
        if (eventsEmpty) eventsEmpty.style.display = 'none';

        eventsGrid.innerHTML = events.map(event => this.createEventCard(event)).join('');
    },

    // Create event card HTML
    createEventCard(event) {
        const iconMap = {
            conference: 'fas fa-users',
            workshop: 'fas fa-tools',
            seminar: 'fas fa-chalkboard-teacher',
            webinar: 'fas fa-video',
            meetup: 'fas fa-handshake'
        };

        const icon = iconMap[event.category] || 'fas fa-calendar';
        const formattedDate = Utils.formatDate(event.date);
        const formattedTime = Utils.formatTime(event.time);

        return `
            <div class="event-card" data-category="${event.category}">
                <div class="event-card-image">
                    <i class="${icon}"></i>
                </div>
                <div class="event-card-content">
                    <span class="event-card-category">${event.category}</span>
                    <h3 class="event-card-title">${Utils.sanitizeHtml(event.title)}</h3>
                    <p class="event-card-description">${Utils.sanitizeHtml(event.description)}</p>
                    <div class="event-card-meta">
                        <div class="event-meta-item">
                            <i class="fas fa-calendar"></i>
                            <span>${formattedDate}</span>
                        </div>
                        <div class="event-meta-item">
                            <i class="fas fa-clock"></i>
                            <span>${formattedTime}</span>
                        </div>
                        <div class="event-meta-item">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${Utils.sanitizeHtml(event.location)}</span>
                        </div>
                        <div class="event-meta-item">
                            <i class="fas fa-users"></i>
                            <span>${event.registrations.length}/${event.capacity} registered</span>
                        </div>
                    </div>
                    <div class="event-card-footer">
                        <div class="event-card-price ${event.amount === 0 ? 'free' : ''}">
                            ${event.amount === 0 ? 'Free' : `₹${event.amount}`}
                        </div>
                        <button class="btn btn-primary" onclick="App.registerForEvent('${event.id}')">
                            <i class="fas fa-user-plus"></i>
                            Register
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    // Filter events by category
    filterEvents(category) {
        const events = Storage.get('events', []);
        let filteredEvents = events;

        if (category !== 'all') {
            filteredEvents = events.filter(event => event.category === category);
        }

        this.displayEvents(filteredEvents);
    },

    // Register for event
    registerForEvent(eventId) {
        const events = Storage.get('events', []);
        const event = events.find(e => e.id === eventId);

        if (!event) {
            Toast.error('Event not found');
            return;
        }

        if (event.registrations.length >= event.capacity) {
            Toast.warning('Event is full');
            return;
        }

        this.showRegistrationModal(event);
    },

    // Show registration modal
   showRegistrationModal(event) {
    const modalContent = `
        <form id="registration-form" class="registration-form">
            <div class="form-group">
                <label class="form-label required">Full Name:</label>
                <input type="text" class="form-input" name="name" required>
            </div>
            <div class="form-group">
                <label class="form-label required">Email Address:</label>
                <input type="email" class="form-input" name="email" required>
            </div>
            <div class="form-group">
                <label class="form-label">Phone Number:</label>
                <input type="tel" class="form-input" name="phone">
            </div>
            <div class="form-group">
                <label class="form-label">Organization:</label>
                <input type="text" class="form-input" name="organization">
            </div>

            <!-- UPI QR Code Section -->
            <div class="form-group" style="text-align:center; margin: 16px 0;">
                <p>Scan the QR code below to pay via UPI:</p>
                <img src="https://github.com/ShabariES/Event/raw/main/WhatsApp%20Image%202025-08-26%20at%2021.34.28_379ba40a.jpg" 
                     alt="UPI QR Code" width="200" height="300" 
                     style="border-radius:8px; box-shadow:0 2px 8px rgba(0,0,0,0.15);" />
                <p style="margin-top:8px; font-size:0.9em;">UPI ID: shabaries2866@oksbi</p>
            </div>

            <div class="form-group">
                <div class="form-checkbox">
                    <input type="checkbox" id="terms" name="terms" required>
                    <label for="terms">I agree to the terms and conditions</label>
                </div>
            </div>
        </form>
    `;

    const footer = `
        <button class="btn btn-tertiary" onclick="Modal.hide(this)">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitRegistration('${event.id}')">
            <i class="fas fa-user-plus"></i>
            Register Now
        </button>
    `;

    Modal.show(modalContent, `Register for ${event.title}`, { footer });
},


    // Submit registration
    submitRegistration(eventId) {
        const form = document.getElementById('registration-form');
        if (!form) return;

        const formData = new FormData(form);
        const registration = {
            id: Utils.generateId(),
            eventId: eventId,
            name: formData.get('name'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            organization: formData.get('organization'),
            registrationDate: new Date().toISOString(),
            status: 'confirmed',
            certificateIssued: false
        };

        const rules = {
            name: [{ type: 'required' }],
            email: [{ type: 'required' }, { type: 'email' }],
            phone: [{ type: 'phone' }]
        };

        const errors = Validator.validateForm(registration, rules);
        if (errors) {
            Object.keys(errors).forEach(field => {
                const input = form.querySelector(`[name="${field}"]`);
                if (input) {
                    input.classList.add('error');
                    Toast.error(errors[field]);
                }
            });
            return;
        }

        if (!formData.get('terms')) {
            Toast.error('Please accept the terms and conditions');
            return;
        }

        const registrations = Storage.get('registrations', []);
        registrations.push(registration);
        Storage.set('registrations', registrations);

        const events = Storage.get('events', []);
        const event = events.find(e => e.id === eventId);
        if (event) {
            event.registrations.push(registration.id);
            Storage.set('events', events);
        }

        Modal.hide('.modal');
        Toast.success('Registration successful! Check your email for confirmation.');

        this.loadEvents();
        this.loadStats();
    },

    // Handle scroll effects
    handleScroll() {
        const navbar = document.querySelector('.navbar');
        if (navbar) {
            if (window.scrollY > 100) {
                navbar.style.background = 'rgba(255, 255, 255, 0.98)';
                navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
            } else {
                navbar.style.background = 'rgba(255, 255, 255, 0.95)';
                navbar.style.boxShadow = 'none';
            }
        }

        this.animateOnScroll();
    },

    // Animate elements when they come into view
    animateOnScroll() {
        const elements = document.querySelectorAll('.feature-card, .event-card');
        elements.forEach(element => {
            const rect = element.getBoundingClientRect();
            const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
            
            if (isVisible && !element.classList.contains('animated')) {
                element.classList.add('animated');
                element.style.animation = 'fadeInUp 0.6s ease-out forwards';
            }
        });
    },

    // Handle window resize
    handleResize() {
        const navToggle = document.getElementById('nav-toggle');
        const navMenu = document.getElementById('nav-menu');
        
        if (window.innerWidth > 767) {
            if (navToggle) navToggle.classList.remove('active');
            if (navMenu) navMenu.classList.remove('active');
        }
    },

    // Initialize animations
    initializeAnimations() {
        const style = document.createElement('style');
        style.textContent = `
            .feature-card, .event-card {
                opacity: 0;
                transform: translateY(30px);
                transition: all 0.6s ease-out;
            }
            
            .feature-card.animated, .event-card.animated {
                opacity: 1;
                transform: translateY(0);
            }
            
            @keyframes fadeInUp {
                from {
                    opacity: 0;
                    transform: translateY(30px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
        `;
        document.head.appendChild(style);
    }
};

// Utility function for smooth scrolling
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// Handle page visibility change
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        App.loadStats();
    }
});

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = App;
}

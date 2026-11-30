# Doctor Ekhane Backend

Shared healthcare directory, booking, tracking, portal, and administration API built with Node.js, Express, and MongoDB.

## Features

- 🔐 JWT-based authentication with role management
- 👥 User and Admin role separation
- 📦 Tour package management with CRUD operations
- 🛂 Visa application processing system
- 📅 Booking management with payment tracking
- 📝 Blog and content management
- 🖼️ Gallery and media management
- 📧 Contact form and newsletter system
- 🌐 Bangla localization support
- 🔒 Security middleware (Helmet, CORS, Rate limiting)
- 📁 File upload with Multer/Cloudinary support

## Installation

1. Clone the repository
\`\`\`bash
git clone <repository-url>
cd azhari-travels-backend
\`\`\`

2. Install dependencies
\`\`\`bash
npm install
\`\`\`

3. Set up environment variables
\`\`\`bash
cp .env.example .env
# Edit .env with your configuration
\`\`\`

4. Start the server
\`\`\`bash
# Development
npm run dev

# Production
npm start
\`\`\`

## API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/update-password` - Update password

### Tour Package Endpoints
- `GET /api/packages` - Get all packages (with filters)
- `GET /api/packages/featured` - Get featured packages
- `GET /api/packages/:id` - Get single package
- `POST /api/packages` - Create package (Admin)
- `PUT /api/packages/:id` - Update package (Admin)
- `DELETE /api/packages/:id` - Delete package (Admin)

### Booking Endpoints
- `GET /api/bookings` - Get user bookings
- `POST /api/bookings` - Create new booking
- `GET /api/bookings/:id` - Get booking details
- `PUT /api/bookings/:id` - Update booking

### Admin Endpoints
- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/users` - Manage users
- `GET /api/admin/bookings` - Manage all bookings
- `GET /api/admin/visa-applications` - Manage visa applications

## Database Models

- **User**: User accounts with role-based access
- **TourPackage**: Travel packages with itinerary
- **Booking**: Customer bookings with payment tracking
- **VisaApplication**: Visa processing system
- **Blog**: Content management for travel blogs
- **FAQ**: Frequently asked questions
- **Gallery**: Image gallery management
- **Contact**: Contact form submissions
- **Newsletter**: Email subscription management

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS protection
- Helmet security headers
- File upload restrictions

## Localization

The API supports Bangla localization for:
- Error messages
- Success messages
- Validation messages
- Email templates

## File Upload

Supports file uploads for:
- User profile photos
- Package images
- Visa documents
- Gallery images

## Email Notifications

Automated emails for:
- Booking confirmations
- Visa application updates
- Admin notifications
- Newsletter subscriptions

## Deployment

The application is ready for deployment with:
- Environment-based configuration
- PM2 process management support
- Docker containerization ready
- MongoDB Atlas compatibility

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.

## Manual English and Bengali translations

Open **Admin → Languages & Translations** to search interface or published-content text, edit its English and Bengali versions, and save. Both versions are required; keep any `{{p0}}` placeholders intact. Concurrent edits are protected: reload an entry if another administrator saved it first.

Superadmins can choose the default language. Visitors and staff can switch languages; their choice is remembered. Switching preserves entered form values. Phone numbers, email addresses, reference IDs, blood groups, and private patient-entered data retain their original values.

Use **Refresh published content** after editing directory records or articles, then filter for missing translations. Public content is also refreshed automatically when the catalog is requested. Missing registered translations display a localized pending label rather than the other language. Only published, allowlisted public fields are registered; private patient records and contact identifiers are excluded. Unpublished content is removed from the content catalog.

The built-in interface catalog includes both languages. No translation API or API key is required. Automatic translation integration is deferred. Existing production articles and profiles still need their alternate-language versions entered manually.

Validate with `node scripts/check-translations.js` and `node scripts/test-translations.js`. When deploying this feature, deploy the API before the two clients. The clients contain a built-in interface catalog for temporary API outages.

### Bilingual content entry and organized translations

Doctor, hospital, blog, ambulance, blood-donor, and ambulance-page forms now include a **Bengali translations** section. Enter the original fields, open the matching field in that section, and enter English and Bengali versions before saving the normal form. Lists and blog paragraphs have separate labeled entries. Existing translations are loaded automatically. Identity/contact numbers, dates, fees and other machine values are not translated. If both parts of a name have translations, an unedited full-name translation can be assembled automatically.

Translation changes are saved first as private drafts; the content form then saves its original fields. A validation error in the original form does not erase the translation draft. Published-content scanning controls what appears in the public catalog. Manually edited translations are retained when content is unpublished, but hidden publicly, so republishing restores them. Identical original text shares one translation across records.

In Languages & Translations, use **Page or section**, search, and **Missing translations only** together. Entries show readable locations and completion status instead of source-code paths. Static page text remains editable there; public content can also be translated directly in its content form.

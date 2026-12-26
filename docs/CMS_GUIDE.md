# CMS Guide for Creative Hands Academy Staff

Sign in at **https://cha-web-iota.vercel.app/admin/login** (or **https://cha.com.ng/admin/login** once the domain's DNS is live) with the staff email and password created for you by a Super Administrator. Use the **Sign out** button at the bottom of the sidebar when finished, especially on shared computers. Use the **Day / Night** toggle in the sidebar to switch the CMS and public website between light and dark themes; your choice is remembered in this browser and shared with the website and portal.

## 1. Roles at a glance

| You are… | You can manage |
| --- | --- |
| **Content Editor** | Website pages, programmes, student life, gallery, news, testimonials, leadership |
| **Website Administrator** | Everything a Content Editor can, plus admission enquiries, contact messages and website settings |
| **Super Administrator** | Everything, plus staff users and roles |

Links your role cannot use are hidden from the sidebar. If you open a restricted address directly, you are redirected to the dashboard with a notice.

## 2. Dashboard

The dashboard shows the number of new enquiries/messages, news, gallery images, programmes and testimonials. The **Content checklist** lists items that still need confirmed information from the school (logo, programmes, leadership, testimonials, activities, real photographs, first news article, email address, SEO description). Click any item to go straight to the relevant section.

## 3. Editing website pages

**Website pages** in the sidebar covers every public page:

- **Homepage** - hero slider (managed with the slide editor described below), welcome, educational philosophy, why choose us, programmes heading, learning environment, boarding, student life heading, gallery heading, news heading, testimonials heading, CTA (call-to-action) and contact cards
- **About Us** – introduction, story, mission, vision, core values, educational philosophy, leadership heading
- **Academics intro** – page heading and introduction (programmes are added under **Programmes**)
- **Admissions** – introduction, application process steps, requirements, FAQs and help note
- **Boarding** – introduction plus boarding information sections (accommodation, welfare, supervision, daily routines, safety, meals, enquiries)
- **Student Life** – introduction and seven activity area cards (sports, creative activities, arts & crafts, cultural activities, clubs & societies, competitions, school events)
- **Gallery intro**, **News intro**, **Contact intro** – page headings and intro text

Each section is a collapsible card. Click it to open the editor:

- **Title / Subtitle / Body Text** – text shown in that section. Separate paragraphs with a blank line.
- **Section Image** – upload a photo or paste an image URL/path. The school's real logo and photographs supplied from `G:\CHA Images` are already seeded for the main sections (hero, welcome, learning environment, boarding, about and the 16-photo gallery); you can replace them with new uploads. A clearly labelled illustrative placeholder is shown only when an image field is empty or still points to a placeholder file.
- **Items / Cards** – used by sections that show cards, steps or FAQs (for example “Why choose us”, the admissions process, requirements, FAQs and core values). Add items at the bottom of the list, edit them inline, reorder with the arrows or remove them. The hint under the list explains what the items look like on the website.
- **CTA button hint:** In the Homepage `cta` section, Item 1 is the primary button (title = button label, text = link such as `/admissions#enquiry`) and Item 2 is the call button (title = label, text = `tel:08060915447`).
- **Sort Order** - lower numbers appear first.
- **Show this section on the public website** - untick to hide the section without deleting it.

**Homepage hero slides (typing slider):** the `hero` section on **Homepage** opens a dedicated slide editor instead of the generic title/subtitle fields. Each slide card has:

- **Slide picture** - upload or paste the image shown on the right of the hero while that slide is active.
- **Headline (typed first)** - the large heading typed out letter by letter.
- **Supporting text (typed after the headline)** - the short paragraph typed once the headline finishes.
- **Typing speed (ms per letter)** - lower is faster (10-250 ms, default 45).
- **Hold after typing (seconds)** - how long the completed slide stays before the picture and text switch to the next slide (0.8-30 s, default 4.5 s).
- Use the up/down arrows to reorder slides and the bin icon to remove one; **Add slide** appends a new slide. Slide 1 opens the homepage and its headline/text/picture are also mirrored to the section's fallback fields. With two or more slides the hero rotates automatically; with one slide the text types out once and stays. The first slide's HTML is server-rendered so search engines and test scripts see the real headline and photo, while the homepage's School JSON-LD keeps the legacy `/assets/cha/logo.jpg` reference; visitors who prefer reduced motion see completed slides without typing and use the dots to switch manually. Dots, a pause/play control and an `01 / 03` counter appear on the hero.

Click **Save Section**. The public website updates immediately.

## 4. Adding and replacing images

Every image field has an upload area:

1. Click **Click to upload an image** (or **Replace image**).
2. Choose a JPG, PNG, WebP, GIF or SVG file up to 8 MB.
3. Wait for the preview to appear — the image is uploaded to Supabase Storage.
4. Click the section's **Save** button to publish the change.

You can also paste an existing URL or `public/assets/...` path into the field under the upload box. **Remove** clears the image. Removing an image in the CMS does not delete the file from Storage.

The site already uses genuine school photographs supplied by the school: 24 optimised files (transparent `logo.png`, legacy `logo.jpg`, hero, campus, pupils, cultural and classroom artwork photos) live in `public/assets/cha/` and are registered in `src/lib/images.ts`. The real transparent logo is set in **Site settings -> Branding** (`/assets/cha/logo.png`), section images are set in Website pages, the hero slides use `hero.jpg`, `pupils-cultural.jpg` and `pupils-mural.jpg`, and 16 real photos were seeded into the gallery (the six illustrative placeholder gallery rows were removed).

Use genuine school photographs with permission. Do not upload photos of students without the school's consent. Captions should describe only what is visible or what the school has confirmed; do not assign official dates, event names or facility claims to a photo unless the school confirms them. Keep image files reasonably compressed (WebP/JPG around 1600 px wide is usually plenty).

## 5. Academic programmes

**Programmes** in the sidebar → **Add a new programme**:

- **Programme Title** (required) – only use confirmed levels/programmes from school management
- **Age or Class Range** – e.g. “Ages 3–5” (only if confirmed)
- **Description** – short paragraph
- **Learning Objectives** – one per line
- **Programme Photograph**, **Sort Order**, **Published on website**

Published programmes appear on the homepage (up to 6) and the Academics page. While none are published, the public site shows a friendly “Programmes coming soon” message and a contact link. Click an existing programme to edit or delete it.

## 6. Student life

- **Student Life activities** (sidebar) manages specific confirmed activities (title, category, description, photo, sort order, published). Published items appear on the homepage and the Student Life page.
- The descriptive area cards (Sports, Creative Activities, Arts & Crafts, Cultural Activities, Clubs & Societies, Competitions, School Events) are edited under **Website pages → Student Life**.

## 7. Gallery

**Gallery** in the sidebar has two parts:

- **Add a gallery image** – upload the image, title, category, caption, alt text (describe what is shown for accessibility/SEO), sort order, published, and the **“This is an illustrative placeholder”** tick box.
- **Gallery categories** – add, rename, reorder or delete categories (e.g. Campus, Students, Events, Sports).
- Existing images are listed below. Click one to edit or delete it.

**Replacing the temporary placeholders:**

1. Upload the real photograph as a new gallery image (or edit an existing placeholder row and use **Replace image**).
2. **Untick “This is an illustrative placeholder”** on real photos — this removes the public “Illustrative placeholder” badge.
3. Publish the real image, then delete the placeholder rows. The gallery notice at the top of the public page disappears automatically once no placeholders remain.

## 8. News & events

**News & events** in the sidebar lists All / Published / Scheduled / Drafts articles with search. Click **New Article** to write one.

- **Title**, **URL slug** (auto-generated from the title; you can change it — lowercase letters, numbers and hyphens only), **Category** (free text, e.g. Announcements, Events, School News), **Short summary**, **Article Content**, **Featured Image**.
- **Article formatting:** separate paragraphs with a blank line. Supported simple formatting:
  - `## Sub-heading`
  - `- bullet item`
  - `> quoted text`
  - `**bold text**`
  - `[link text](https://example.com)`
- **Status:**
  - **Draft** – private, not on the website.
  - **Scheduled** – publishes automatically at the chosen date/time (the site only shows it at/after that time).
  - **Published** – visible now (or at the chosen future date/time). Leave the date empty to publish immediately.
- **SEO** – optional title and meta description; the title, summary and image are used if left blank.

Saving a new article opens its edit page. Editing an existing article shows **View live** when it is published, and a **Danger zone** at the bottom to delete it permanently.

## 9. Testimonials

**Testimonials** → add a parent/guardian name, role, quote and optional photo. Publish only with the parent's permission. Published testimonials appear on the homepage; the section shows a friendly note when none are published.

## 10. Leadership

**Leadership** → add confirmed names, role/title, short biography, photo, sort order and published status. Published profiles appear on the About page; until then the page shows “Leadership profiles coming soon”.

## 11. Admission enquiries (Website Admin / Super Admin)

**Admission enquiries** lists submissions from the public admission form, newest first. Filter by All / New / Contacted / Closed.

Each enquiry shows parent/guardian name, student name and intended class, tap-to-call phone, email and message. Use the status box on the right and **Save status** to track follow-up (New → Contacted → Closed). **Delete enquiry** permanently removes it. The **New admission enquiries** count on the dashboard reflects items still marked New.

The school is not automatically emailed about new enquiries — check this page regularly.

## 12. Contact messages (Website Admin / Super Admin)

**Contact messages** works like enquiries with statuses All / New / Read / Replied / Closed. Use **Reply by email** to open your mail app with the sender and subject filled in, update the status, or delete the message.

## 13. Website settings (Website Admin / Super Admin)

**Site settings** contains:

- **School Information** – school name, tagline (defaults to the long "Nurturing creativity, building strong character, and inspiring academic excellence..." footer tagline), full address, primary/secondary phone, email, WhatsApp number (international format, digits only e.g. `2348060915447`), footer note.
- **Branding & Logo** – upload the official transparent logo (used in the public header/footer/loader, portal login, admin login and portal sidebar on dark backgrounds with no white box; default `/assets/cha/logo.png`; the legacy `logo.jpg` is kept for School JSON-LD and old links) and the social sharing image (Open Graph, recommended 1200×630).
- **Social Media & Map** – Facebook, Instagram, X/Twitter, YouTube URLs and the Google Maps embed URL.
- **SEO & Social Preview** – default SEO title and meta description (aim for 150–160 characters).

Click **Save Website Settings**. Saving requires a manager role.

## 14. Users & roles (Super Admin only)

**Users & roles** explains the three website CMS roles (`super_admin`, `website_admin`, `content_editor`) and lists website CMS accounts. School portal accounts (teachers, registrars, parents, students, etc.) are managed in `/portal/team` (**Team & accounts**); see [PORTAL_GUIDE.md](PORTAL_GUIDE.md).

- **Create a new staff account** – enter email, full name, a temporary password (8+ characters) and role. Share the password securely; the user can change it later via Supabase Auth.
- **Edit an account** – change the full name and role, then **Save Changes**.
- **Delete account** – removes the account and its access immediately.
- You cannot remove your own Super Administrator role or delete your own account (safety rule to avoid locking everyone out).

## 15. Everyday content workflow

1. Log in at `/admin/login`.
2. Check the dashboard checklist and new enquiries/messages.
3. Add or update content (pages, programmes, gallery, news, etc.) and save.
4. Open the public website in a new tab to confirm the change (hard-refresh if your browser cached the old page).
5. Sign out when done.

## 16. What not to do

- Do not publish unconfirmed details — founding year, staff names, results, awards, levels, fees, curriculum or accreditation — unless school management has approved them.
- Do not present temporary illustrative images as real school photographs; keep the “placeholder” flag on them until real photos replace them.
- Do not upload unauthorized photos of children or staff.
- Do not share Super Administrator passwords.

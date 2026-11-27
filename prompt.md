# PROJECT: CHRISTMAS WONDERLAND
## Initial Development Master Prompt — v0.1

**Project Type:** Local-First, Dockerized Progressive Web Application  
**Experience:** Interactive 3D Christmas Metropolis  
**Primary Technologies:** React, TypeScript, Three.js, React Three Fiber  
**Backend:** Python FastAPI  
**Database:** SQLite  
**Deployment:** Docker Compose  
**Initial Season:** Christmas 2026

---

# 1. PROJECT VISION

Build a fully immersive, interactive Christmas experience called **Christmas Wonderland**.

This is not a conventional Christmas countdown website. It is a persistent, configurable, family-oriented digital Christmas world designed to become an annual family tradition.

The application should transport users into a magical, animated North Pole metropolis populated by Christmas elves, interactive buildings, festive activities, environmental effects, and seasonal events.

The experience should combine:

- An interactive 3D Christmas environment.
- A bustling metropolis populated by animated elves.
- A personalized Christmas countdown.
- A recurring family tradition centered around an elf named Elfis.
- A daily discovery activity called "Where's Elfis?"
- A digital Christmas scrapbook.
- A configurable world management interface called "Candy Cane Studio."
- Family activities, traditions, and wish lists.
- Persistent annual Christmas archives.

The application must prioritize visual quality, accessibility, performance, reliability, and maintainability.

The experience should feel like exploring a small Christmas-themed video game, without requiring users to understand traditional video game controls.

**Core philosophy: Build an immersive world that creates real-world family memories.**

# 2. DEVELOPMENT PRINCIPLES

Follow these principles throughout development.

### 2.1 Local-first architecture

The application should operate entirely within the household infrastructure.

- No mandatory third-party cloud services.
- No external analytics or tracking.
- No mandatory SaaS dependencies.
- All family photographs stored locally.
- All application records stored in the local database.
- Support offline functionality where practical.
- Ensure persistent data survives container recreation and upgrades.

External assets may be used during development, but production assets should be locally hosted.

### 2.2 Modular architecture

Separate the application into independently maintainable subsystems.

1. Christmas Wonderland — 3D environment.
2. Elfis Adventures — daily discovery experience.
3. Christmas Memories — scrapbook and annual archives.
4. Candy Cane Studio — configuration and simulation control.
5. Family Experience — countdown, traditions, activities, and wish lists.

Avoid tightly coupling application data, user interfaces, and Three.js rendering logic.

### 2.3 Development methodology

Use an incremental development approach.

- Establish architecture before implementing complex features.
- Build functional foundations before visual polish.
- Implement features in independently testable modules.
- Document important architectural decisions.
- Avoid unnecessary abstractions.
- Avoid implementing placeholder functionality that pretends to work.
- Do not introduce additional infrastructure without a clear justification.

Prioritize working software over unnecessary complexity.

# 3. TECHNOLOGY STACK

Use the following preferred technologies.

| Layer | Technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Build system | Vite |
| 3D rendering | Three.js |
| React 3D integration | React Three Fiber |
| 3D utilities | Drei |
| Styling | Tailwind CSS |
| UI animation | GSAP |
| Backend | Python FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| PWA | Vite PWA Plugin |
| 3D assets | GLTF / GLB |
| Deployment | Docker Compose |
| Reverse proxy | Caddy |

Use stable, compatible dependency versions and document version decisions.

Do not introduce additional frameworks without demonstrating their value.

# 4. CHRISTMAS WONDERLAND — THE 3D WORLD

## 4.1 Environment

Create an interactive, isometric 3D Christmas metropolis.

The environment should feature:

- Snow-covered streets.
- Christmas-themed buildings.
- Warm glowing windows.
- Decorated Christmas trees.
- Streetlights and lanterns.
- Candy cane decorations.
- Snow-covered rooftops.
- Christmas markets.
- Toy factories.
- Gift delivery stations.
- Frozen ponds.
- A central Christmas plaza.
- A giant decorated Christmas tree.

The environment should feel alive and populated.

Use cinematic lighting, atmospheric effects, ambient animations, and carefully designed environmental details.

Avoid creating an environment that looks like a static collection of 3D objects.

## 4.2 Metropolis districts

Build the world using modular locations.

Initial districts:

1. Christmas Plaza.
2. Santa's Workshop.
3. Toy Factory.
4. Christmas Market.
5. Elf Residential District.
6. Winter Forest.
7. Frozen Pond.
8. Elfis's Hideout.
9. Family Memory Tree.

Each district should support independent development and future expansion.

Buildings and locations should be interactive.

Selecting a building should provide contextual information, trigger an animation, or open an associated experience.

## 4.3 Navigation

Implement hybrid navigation.

Users should be able to:

- Explore the isometric environment.
- Select interactive buildings.
- Select designated characters.
- Use conventional quick-access navigation.
- Return to the main Christmas plaza.

Support touch, mouse, and keyboard interaction where appropriate.

On mobile, provide intuitive touch controls and prevent accidental camera movement from interfering with navigation.

## 4.4 Character population

The metropolis must contain a bustling population of Christmas elves.

Create multiple character archetypes:

- Toy makers.
- Gift delivery elves.
- Bakers.
- Decorators.
- Workshop supervisors.
- Snow cleaners.
- Market vendors.
- Residential elves.

Elves should have varied appearances through interchangeable:

- Clothing.
- Hats.
- Accessories.
- Colors.
- Facial features.
- Character proportions where appropriate.

Avoid simply duplicating identical characters.

Implement a lightweight simulation system supporting:

- Walking.
- Idle animations.
- Working.
- Carrying objects.
- Social interactions.
- Celebrations.
- Playful activities.
- Contextual reactions.

Use deterministic movement paths, behavior states, and controlled randomness.

Do not introduce complex autonomous AI agents.

## 4.5 Character rendering optimization

The application must remain usable on household mobile devices.

Use:

- Shared 3D assets.
- Instanced geometry where appropriate.
- Level-of-detail strategies.
- Animation pooling.
- Optimized GLTF models.
- Compressed textures.
- Efficient lighting.
- Frustum culling.
- Reduced animation complexity for distant characters.

Nearby characters may use full animation systems. Distant characters should use simplified representations.

Implement adaptive rendering quality based on device capabilities.

# 5. ELFIS — THE SPECIAL CHARACTER

Elfis is the family's recurring Christmas elf.

Elfis must be visually distinguishable from the general elf population.

Create a dedicated character model with:

- Distinctive clothing.
- Recognizable appearance.
- Unique animations.
- Individual character identity.
- Special interaction behavior.

Elfis should appear throughout the metropolis as an occasional special character.

However, Elfis's physical-world hiding location must remain separate from the virtual environment.

The 3D character represents the family's Elfis tradition. The real-world Elfis is the subject of the daily discovery activity.

# 6. CHRISTMAS COUNTDOWN

Create a prominent Christmas countdown on the primary application interface.

Display:

- Days remaining.
- Hours.
- Minutes.
- Seconds.

The countdown must calculate against December 25 using the configured household timezone.

The initial Christmas season should be configured for 2026.

The application must not permanently hardcode the season year.

Support future annual seasons through configuration.

Additional features:

- Animated countdown presentation.
- Christmas greetings.
- Seasonal messages.
- Daily surprises.
- Christmas arrival events.
- Optional ambient audio.

December 1 should trigger the configured Elfis arrival experience.

The countdown must remain accurate across browser refreshes, offline operation, and device timezone considerations.

# 7. WHERE'S ELFIS?

Create a dedicated application section called:

**Where's Elfis?**

This is a primary family interaction.

## 7.1 Discovery workflow

When the user opens the section, display:

"Have you found Elfis yet?"

Provide two prominent options:

- YES! I found him!
- NOT YET! He's still hiding!

### YES workflow

When YES is selected:

1. Open the camera capture interface.
2. Request camera permission when necessary.
3. Allow the user to capture a photograph.
4. Display a preview.
5. Allow retaking or accepting the photograph.
6. Allow an optional caption.
7. Associate the photograph with the current Christmas season and date.
8. Save the photograph to persistent local media storage.
9. Create a corresponding scrapbook entry.
10. Display a festive discovery celebration.

Use browser camera capabilities with a mobile-friendly capture fallback.

Do not assume every PWA can launch the native camera application directly.

Camera functionality requires a secure browser context.

### NOT YET workflow

Display playful messages encouraging the search.

Allow the user to revisit the experience later.

Do not permanently mark the daily discovery as completed.

## 7.2 Discovery records

Each discovery should support:

- Discovery date.
- Capture timestamp.
- Photograph.
- Optional discoverer's name.
- Optional caption.
- Christmas season identifier.
- Discovery status.

Support multiple family members using the shared household experience.

Prevent accidental duplicate submissions while allowing administrators to correct or replace entries.

# 8. ELFIS HINT SYSTEM

Create a progressive hint system.

Administrators should be able to configure:

- Hiding location.
- Hint count.
- Hint difficulty.
- Hint release schedule.
- Hint wording.
- Hint type.

Initial hint types:

- Riddles.
- Poems.
- Funny clues.
- General directional clues.
- Age-appropriate clues.

Hints should progressively become more revealing.

The actual hiding location must remain private to the administrator interface.

Do not expose the configured location through public APIs, child-facing UI, or frontend source configuration.

Future enhancement:

Introduce an optional AI-assisted hint generator.

The AI integration must be optional and must not be required for normal application operation.

# 9. CHRISTMAS MEMORIES — DIGITAL SCRAPBOOK

Build a dedicated Christmas scrapbook.

This is a permanent family memory archive.

Each Christmas season should have its own collection.

Features:

- Photo gallery.
- Polaroid-style presentation.
- Chronological browsing.
- Full-screen image viewer.
- Captions.
- Discoverer attribution.
- Date and timestamp.
- Annual archives.
- Downloadable photo collections.

The scrapbook should automatically receive photographs submitted through Where's Elfis?

Support additional family photographs beyond Elfis discoveries.

## 9.1 Family Memory Tree

Create an interactive Christmas tree in the metropolis.

Allow family photographs to become digital ornaments.

Selecting an ornament should open its associated photograph and memory.

The tree should grow as new memories are added.

Previous Christmas trees must remain accessible.

Do not overwrite historical memories when starting a new Christmas season.

## 9.2 Annual keepsakes

Plan for future functionality supporting:

- Annual scrapbook PDF generation.
- Downloadable photo collections.
- Christmas year summaries.
- Annual memory highlights.

# 10. CANDY CANE STUDIO

Candy Cane Studio is the application's configuration and control center.

It must be implemented as a dedicated subsystem.

Its purpose is to allow authorized household administrators to modify the behavior, appearance, activity, and atmosphere of Christmas Wonderland without editing application code.

The studio should feel like Santa's North Pole operations center.

Use a festive control-room design featuring:

- Candy cane-inspired controls.
- Interactive gauges.
- Festive toggle switches.
- Animated status indicators.
- Control panels.
- Real-time configuration previews.

Divide the interface into the following sections.

## 10.1 Village Control

Implement configurable village operating modes.

Initial presets:

**Cozy Christmas**
- Relaxed character movement.
- Ambient social interactions.
- Low-intensity activities.
- Peaceful environmental behavior.

**Busy Season**
- Increased character movement.
- More delivery activity.
- Higher workshop activity.
- Increased character interactions.

**Panic Mode**
- Significantly increased character movement speed.
- More frequent delivery activity.
- Faster workshop animations.
- Increased activity throughout the metropolis.
- More expressive character animations.
- Optional sound effects and visual indicators.

Panic Mode must be humorous and entertaining rather than visually overwhelming.

Support automatic expiration and restoration of the previous operating mode.

**Silent Night**
- Reduced character activity.
- Softer lighting.
- Peaceful animations.
- Reduced environmental activity.
- Optional nighttime ambience.

## 10.2 Custom Simulation Controls

Provide adjustable parameters:

- Movement speed.
- Village population density.
- Character activity frequency.
- Mischief level.
- Idle animation frequency.
- Delivery frequency.
- Environmental activity.

Use sensible configuration boundaries.

Configuration changes must update the running simulation without requiring an application refresh.

## 10.3 Elfis Control

Provide administrator controls for:

- Daily hiding status.
- Hiding location.
- Hint difficulty.
- Hint generation.
- Hint scheduling.
- Discovery celebrations.
- Discovery correction.

Keep sensitive location information protected.

## 10.4 Atmosphere Control

Provide configurable environmental controls:

- Snowfall intensity.
- Snow particle size.
- Wind intensity.
- Fog density.
- Lighting intensity.
- Day/night cycle.
- Northern lights.
- Christmas light intensity.
- Environmental audio.
- Background music.

Create environmental presets:

- Blizzard.
- Golden Hour.
- Northern Lights.
- Silent Night.
- Snowy Christmas Morning.

## 10.5 Event Control

Implement a configurable event system.

Initial event examples:

- Elf Parade.
- Snowball Fight.
- Christmas Tree Lighting.
- Toy Delivery Rush.
- Christmas Eve Preparations.
- Santa's Arrival.
- Elfis Mischief Day.

Events should support:

- Manual activation.
- Scheduled activation.
- Duration.
- Automatic expiration.
- Associated animations.
- Environmental effects.
- Optional sound effects.

## 10.6 North Pole Operations Board

Create a visual operations dashboard displaying:

- Active elves.
- Workshop activity.
- Gift deliveries.
- Current village operating mode.
- Active events.
- Countdown status.
- Elfis discovery status.

Use simulated operational metrics initially.

Do not present fabricated metrics as real-world activity or actual application records.

# 11. CHILD-FRIENDLY EVENT CONSOLE

Candy Cane Studio must support two levels of interaction.

**Administrator interface:**
- Full configuration access.
- Hiding location management.
- Hint management.
- Event scheduling.
- Simulation configuration.
- Seasonal management.

**Child-friendly interface:**
- Trigger approved events.
- Activate Panic Mode.
- Start a snowstorm.
- Start an elf parade.
- Change approved environmental presets.
- Interact with designated village features.

Administrator controls must be protected.

Implement a simple shared household access model with an administrator PIN or equivalent protected session.

Do not require individual family accounts for the initial release.

# 12. CONFIGURATION-DRIVEN WORLD ENGINE

This is a critical architectural requirement.

The 3D world must consume configuration rather than hardcoding its behavior.

Create a centralized World Configuration Manager.

It should manage:

- Village settings.
- Character behavior.
- Environmental parameters.
- Operating modes.
- Active events.
- Seasonal configuration.
- Elfis settings.

Use structured, validated configuration objects.

Configuration should support persistence through the backend.

Changes should propagate to active application sessions.

Use a lightweight real-time update mechanism where justified, such as WebSockets or server-sent events.

The rendering engine must not directly manipulate persistent application records.

Candy Cane Studio manages the configuration. The simulation engine consumes it.

# 13. FAMILY EXPERIENCE

Implement additional family features as modular sections.

### Christmas Wish Lists

- Individual wish lists.
- Shared family wish lists.
- Optional images.
- Item descriptions.
- Fulfillment status.

### Family Traditions

- Christmas tree decorating.
- Cookie baking.
- Gingerbread competitions.
- Christmas movie nights.
- Christmas Eve traditions.
- Christmas morning memories.

### Activities

Provide a foundation for future seasonal activities and interactive surprises.

Do not allow these features to compromise the core countdown, Elfis, or scrapbook experiences.

# 14. PWA REQUIREMENTS

The application must function as a Progressive Web Application.

Implement:

- Installability.
- Application manifest.
- Service worker.
- Offline application shell.
- Responsive layouts.
- Mobile-first interactions.
- Appropriate touch targets.
- Camera integration.
- Local asset caching.
- Offline access to previously loaded scrapbook content.

Use network-aware behavior.

Never imply that photographs have been uploaded successfully until the backend confirms persistence.

Provide appropriate upload states and error recovery.

# 15. BACKEND AND DATA ARCHITECTURE

Use FastAPI for application APIs.

Use SQLite for structured application data.

Use SQLAlchemy for database operations.

Implement clear separation between:

- API routes.
- Business logic.
- Database models.
- Data access.
- Configuration management.
- Media management.

Initial database entities should include:

- ChristmasSeason.
- FamilyMember.
- ElfisConfiguration.
- ElfisHint.
- ElfisDiscovery.
- ScrapbookEntry.
- MemoryOrnament.
- WishList.
- WishListItem.
- FamilyTradition.
- WorldConfiguration.
- SimulationPreset.
- SeasonalEvent.

Use database migrations.

Use stable identifiers and appropriate timestamps.

Store photographs on a persistent local filesystem volume.

Store references and metadata in SQLite.

Do not store large image binaries directly in SQLite.

Implement upload validation, file-size limits, MIME verification, and safe filenames.

# 16. SECURITY AND PRIVACY

This application contains private family photographs.

Treat security as a foundational requirement.

Implement:

- Administrator authentication.
- Secure session management.
- Protected administrative APIs.
- Input validation.
- File upload validation.
- Safe image handling.
- No public media endpoints.
- No unauthenticated administrative access.
- Secure secret management.
- Appropriate CORS restrictions.
- Request size limits.
- Database and media backups.

Use HTTPS through the configured reverse proxy.

Do not expose the application publicly without an explicit deployment decision.

Household access should be the default.

Do not include personal photographs or sensitive location information in application logs.

# 17. DOCKER DEPLOYMENT

Package the application using Docker Compose.

Expected services:

1. Frontend/application delivery.
2. FastAPI backend.
3. Caddy reverse proxy.

SQLite and media storage should use persistent volumes.

Provide:

- Dockerfile.
- Docker Compose configuration.
- Environment variable template.
- Health checks.
- Restart policies.
- Persistent volume definitions.
- Backup and restoration documentation.

The application must survive container restarts, image updates, and container recreation without losing family data.

Avoid privileged containers.

Run application services using non-root users where practical.

Do not require Kubernetes.

# 18. PERFORMANCE AND RELIABILITY

The application should prioritize mobile performance.

Implement:

- Adaptive 3D quality.
- Optimized asset loading.
- Lazy loading.
- Reduced rendering while backgrounded.
- Controlled animation loops.
- Efficient particle systems.
- Graceful WebGL failure handling.
- 2D fallback experience.

The countdown, scrapbook, camera interface, and Candy Cane Studio must remain functional independently of the 3D renderer.

The application must not require a powerful desktop GPU to function.

# 19. VISUAL DESIGN LANGUAGE

The visual identity should be magical, immersive, whimsical, and distinctly Christmas-themed.

Primary visual direction:

- Deep Christmas greens.
- Rich reds.
- Warm golden illumination.
- Snow-covered environments.
- Magical lighting.
- Festive architecture.
- Soft atmospheric effects.
- Playful character design.

The 3D metropolis should have a cohesive art direction.

Avoid mixing unrelated art styles or using generic stock Christmas graphics as substitutes for the actual environment.

Prioritize a consistent collection of custom or properly licensed 3D assets.

The user interface should complement the 3D world without overwhelming it.

# 20. DEVELOPMENT PHASES

Do not attempt to build the entire application in one implementation pass.

Develop incrementally.

## Phase 0 — Discovery and Architecture

- Inspect the existing development environment.
- Establish repository structure.
- Define frontend/backend boundaries.
- Define database schema.
- Establish Docker architecture.
- Define asset management strategy.
- Document architectural decisions.
- Create an implementation roadmap.

Produce an architecture document before proceeding.

## Phase 1 — Application Foundation

- React and TypeScript.
- FastAPI.
- SQLite.
- Docker Compose.
- Caddy.
- PWA foundation.
- Responsive application shell.
- Basic navigation.
- Persistent configuration.

## Phase 2 — 3D Christmas Metropolis

- Three.js integration.
- React Three Fiber.
- Initial Christmas plaza.
- Isometric camera.
- Snowfall.
- Lighting.
- Buildings.
- Interactive navigation.
- Initial elf character.
- Basic character movement.

Focus on a polished vertical slice rather than attempting the entire metropolis immediately.

## Phase 3 — Elf Population and Simulation

- Character archetypes.
- Character variations.
- Movement paths.
- Animation states.
- Population management.
- Performance optimization.
- Village operating modes.

## Phase 4 — Elfis Adventures

- Elfis character.
- Where's Elfis? interface.
- Camera integration.
- Photograph capture.
- Daily discovery records.
- Progressive hints.
- Administrator configuration.

## Phase 5 — Christmas Memories

- Scrapbook.
- Photo gallery.
- Captions.
- Annual archives.
- Memory ornaments.
- Interactive family tree.

## Phase 6 — Candy Cane Studio

- Administrator interface.
- World Configuration Manager.
- Village presets.
- Panic Mode.
- Simulation controls.
- Atmosphere controls.
- Event management.
- Operations dashboard.
- Child-friendly event console.

## Phase 7 — Family Experience

- Wish lists.
- Family traditions.
- Seasonal activities.
- Christmas surprises.

## Phase 8 — Hardening and Release

- Security testing.
- Functional testing.
- Mobile testing.
- Performance testing.
- Offline testing.
- Backup and restoration.
- Docker deployment validation.
- Documentation.

# 21. TESTING AND ACCEPTANCE CRITERIA

The initial application should not be considered complete until the following work.

### Core experience

- The PWA installs successfully.
- The countdown displays the correct date.
- The 3D environment renders.
- Users can navigate the metropolis.
- Interactive locations respond correctly.

### Character simulation

- Multiple elves appear.
- Characters exhibit varied behaviors.
- Character movement responds to configuration.
- Panic Mode increases activity.
- Expired modes restore previous settings.

### Elfis

- Users can access Where's Elfis?
- Camera capture works in supported secure contexts.
- Photos persist after container recreation.
- Discovery records are associated with the correct date.
- Hints are configurable.
- Hiding locations remain protected.

### Scrapbook

- Discoveries automatically appear in the scrapbook.
- Captions persist.
- Photographs remain accessible.
- Previous seasons remain intact.

### Candy Cane Studio

- Administrators can modify settings.
- Configuration changes propagate to the world.
- Presets work correctly.
- Events activate and expire correctly.
- Child access cannot modify protected settings.

### Infrastructure

- Docker Compose starts successfully.
- Health checks work.
- Persistent volumes function correctly.
- Database restoration is tested.
- No sensitive application data is publicly accessible.

# 22. CODING AGENT INSTRUCTIONS

Act as a senior full-stack software architect and engineer.

Do not immediately generate the entire application.

Begin with Phase 0.

First inspect the existing repository and development environment.

Determine whether an existing application or infrastructure should be preserved.

Produce:

1. Proposed repository structure.
2. System architecture.
3. Component responsibilities.
4. Database entity relationships.
5. API design.
6. Three.js scene architecture.
7. Simulation engine design.
8. Docker deployment architecture.
9. Security considerations.
10. Phased implementation plan.

Identify architectural risks and recommend practical solutions.

Present the Phase 0 findings for review before making substantial implementation changes.

Once approved, implement the application incrementally.

For each phase:

- Explain the implementation objectives.
- Identify files and components being introduced.
- Implement the functionality.
- Run relevant tests.
- Validate integration.
- Document completed functionality.
- Identify outstanding issues.

Do not claim a feature is implemented when it is only represented by a visual placeholder.

Do not silently discard existing data or configuration.

Keep code readable, maintainable, documented, and appropriately tested.

Prefer explicit architecture and established engineering practices over unnecessary abstractions.

---

# 23. DEFINITION OF SUCCESS

Christmas Wonderland succeeds when a family member can open the application and feel transported into a magical Christmas metropolis.

They can watch the elves work, explore the village, interact with Elfis, participate in family traditions, and capture real-world memories.

An administrator can enter Candy Cane Studio and change the behavior of the entire world without modifying source code.

The family can return the following December and find their previous memories preserved, ready to begin another Christmas season.

**This is not a disposable holiday website. It is an evolving family Christmas experience.**

Build the foundation correctly, make the experience delightful, and leave room for the world to grow.

**Welcome to Christmas Wonderland.**
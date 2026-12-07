-- PINSPIRE Seed Script (32 Varied-Aspect-Ratio Pins across 8 Categories)
-- Run in phpMyAdmin or MySQL CLI after creating at least one user account.
USE PinterestFeedDB;

-- Ensure all 8 categories exist (safe if some already exist)
INSERT INTO Categories (CategoryName)
SELECT 'Education' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'education');
INSERT INTO Categories (CategoryName)
SELECT 'Home Decor' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'homedecor');
INSERT INTO Categories (CategoryName)
SELECT 'Fashion' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'fashion');
INSERT INTO Categories (CategoryName)
SELECT 'Photography' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'photography');
INSERT INTO Categories (CategoryName)
SELECT 'Technology' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'technology');
INSERT INTO Categories (CategoryName)
SELECT 'Travel' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'travel');
INSERT INTO Categories (CategoryName)
SELECT 'Food' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'food');
INSERT INTO Categories (CategoryName)
SELECT 'Art' WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE LOWER(REPLACE(CategoryName, ' ', '')) = 'art');

SET @creator_id = (SELECT MIN(UserID) FROM Users);

-- Insert 32 visual pins with varied portrait, square, and landscape dimensions
INSERT INTO Pins (CreatorUserID, Title, Description, MediaURL, IsActive) VALUES
-- Education (4)
(@creator_id, 'Minimalist Study Desk Setup', 'Warm oak desk with natural daylight, linen notebook, and calm focus.', 'https://picsum.photos/seed/study-desk-oak/600/860', 1),
(@creator_id, 'Botanical Field Sketchbook', 'Hand-annotated leaf taxonomy and watercolor study notes.', 'https://picsum.photos/seed/botanical-notes/600/760', 1),
(@creator_id, 'Classical Library Reading Nook', 'Floor-to-ceiling timber bookshelves with warm brass reading lamps.', 'https://picsum.photos/seed/library-nook/600/900', 1),
(@creator_id, 'Architectural Drafting Studio', 'Scale rulers, tracing vellum, and clean geometric study models.', 'https://picsum.photos/seed/drafting-studio/600/520', 1),

-- Home Decor (4)
(@creator_id, 'Sunlit Travertine Living Room', 'Soft bouclé armchair paired with travertine plinth and dried olive branches.', 'https://picsum.photos/seed/travertine-living/600/880', 1),
(@creator_id, 'Wabi-Sabi Ceramic Vessels', 'Hand-thrown stoneware vases in matte ivory and terracotta glazes.', 'https://picsum.photos/seed/wabi-ceramics/600/740', 1),
(@creator_id, 'Warm Linen Bedroom Palette', 'Layered oatmeal linen bedding with afternoon window shadows.', 'https://picsum.photos/seed/linen-bedroom/600/620', 1),
(@creator_id, 'Mediterranean Courtyard Archway', 'Limewashed plaster walls, terracotta planters, and dappled sun.', 'https://picsum.photos/seed/courtyard-arch/600/920', 1),

-- Fashion (4)
(@creator_id, 'Tailored Wool Trench Editorial', 'Oversized camel wool coat styled with ivory knitwear and leather loafers.', 'https://picsum.photos/seed/wool-trench/600/900', 1),
(@creator_id, 'Linen Summer Capsule Wardrobe', 'Neutral earth-toned separates in breathable woven linen.', 'https://picsum.photos/seed/linen-capsule/600/780', 1),
(@creator_id, 'Sculptural Gold & Pearl Jewelry', 'Minimalist organic-form earrings photographed on raw travertine.', 'https://picsum.photos/seed/pearl-jewelry/600/640', 1),
(@creator_id, 'Monochrome Streetwear Silhouette', 'Relaxed charcoal tailoring with clean architectural lines.', 'https://picsum.photos/seed/mono-streetwear/600/840', 1),

-- Photography (4)
(@creator_id, 'Golden Hour Desert Dunes', 'Long wind-carved shadows across warm terracotta sand ridges.', 'https://picsum.photos/seed/desert-dunes/600/880', 1),
(@creator_id, '35mm Analog Cafe Morning', 'Soft window grain, espresso crema, and quiet morning light.', 'https://picsum.photos/seed/analog-cafe/600/750', 1),
(@creator_id, 'Misty Alpine Lake Reflection', 'Still mirror water framed by pine silhouettes at dawn.', 'https://picsum.photos/seed/alpine-lake/600/480', 1),
(@creator_id, 'Brutalist Concrete Light Study', 'Sharp afternoon sunbeams cutting across geometric concrete stairs.', 'https://picsum.photos/seed/brutalist-light/600/860', 1),

-- Technology (4)
(@creator_id, 'Custom Mechanical Keyboard Build', 'Anodized aluminum 65% board with muted warm-gray keycaps.', 'https://picsum.photos/seed/mech-keyboard/600/540', 1),
(@creator_id, 'Clean Dual-Monitor Dev Workspace', 'Floating walnut shelf, warm bias lighting, and cable-free desk.', 'https://picsum.photos/seed/dev-workspace/600/720', 1),
(@creator_id, 'Industrial Design Speaker Concept', 'Brushed aluminum grille and tactile rotary volume dial.', 'https://picsum.photos/seed/speaker-design/600/800', 1),
(@creator_id, 'Minimalist Mobile UI Grid Study', 'Editorial typography and warm neutral card hierarchy.', 'https://picsum.photos/seed/mobile-ui-grid/600/860', 1),

-- Travel (4)
(@creator_id, 'Amalfi Coast Cliffside Morning', 'Pastel coastal facades overlooking calm turquoise water.', 'https://picsum.photos/seed/amalfi-morning/600/900', 1),
(@creator_id, 'Kyoto Moss Temple Pathway', 'Quiet stone steps lined with cedar trees and lantern light.', 'https://picsum.photos/seed/kyoto-moss/600/820', 1),
(@creator_id, 'Moroccan Riad Courtyard Pool', 'Zellige tilework, citrus trees, and warm afternoon reflections.', 'https://picsum.photos/seed/moroccan-riad/600/740', 1),
(@creator_id, 'Lisbon Tram & Cobblestone Alley', 'Sun-washed yellow tram climbing historic tiled streets.', 'https://picsum.photos/seed/lisbon-alley/600/880', 1),

-- Food (4)
(@creator_id, 'Artisan Sourdough & Fig Tartine', 'Crusty country loaf topped with whipped ricotta, figs, and honey.', 'https://picsum.photos/seed/fig-tartine/600/840', 1),
(@creator_id, 'Matcha Whisking Ritual', 'Ceremonial matcha in a speckled ceramic chawan on linen.', 'https://picsum.photos/seed/matcha-ritual/600/760', 1),
(@creator_id, 'Rustic Roasted Tomato Pasta', 'Hand-rolled pappardelle with blistered cherry tomatoes and basil.', 'https://picsum.photos/seed/tomato-pasta/600/620', 1),
(@creator_id, 'Citrus & Rosemary Olive Oil Cake', 'Golden-crusted tea cake dusted with powdered sugar on stoneware.', 'https://picsum.photos/seed/olive-oil-cake/600/880', 1),

-- Art (4)
(@creator_id, 'Textured Plaster Abstract Canvas', 'Monochrome warm ivory relief painting with organic palette-knife ridges.', 'https://picsum.photos/seed/plaster-canvas/600/880', 1),
(@creator_id, 'Terracotta Gouache Still Life', 'Warm mid-century botanical study on cotton watercolor paper.', 'https://picsum.photos/seed/terracotta-gouache/600/780', 1),
(@creator_id, 'Sculptural Clay Bust Study', 'Raw unglazed terracotta figure in soft studio side-light.', 'https://picsum.photos/seed/clay-sculpture/600/900', 1),
(@creator_id, 'Charcoal Figure Gesture Drawing', 'Expressive minimalist linework on warm toned sketchbook paper.', 'https://picsum.photos/seed/charcoal-gesture/600/700', 1);

-- Map each seeded pin to its matching CategoryID
INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'education'
WHERE p.Title IN ('Minimalist Study Desk Setup', 'Botanical Field Sketchbook', 'Classical Library Reading Nook', 'Architectural Drafting Studio');

INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'homedecor'
WHERE p.Title IN ('Sunlit Travertine Living Room', 'Wabi-Sabi Ceramic Vessels', 'Warm Linen Bedroom Palette', 'Mediterranean Courtyard Archway');

INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'fashion'
WHERE p.Title IN ('Tailored Wool Trench Editorial', 'Linen Summer Capsule Wardrobe', 'Sculptural Gold & Pearl Jewelry', 'Monochrome Streetwear Silhouette');

INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'photography'
WHERE p.Title IN ('Golden Hour Desert Dunes', '35mm Analog Cafe Morning', 'Misty Alpine Lake Reflection', 'Brutalist Concrete Light Study');

INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'technology'
WHERE p.Title IN ('Custom Mechanical Keyboard Build', 'Clean Dual-Monitor Dev Workspace', 'Industrial Design Speaker Concept', 'Minimalist Mobile UI Grid Study');

INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'travel'
WHERE p.Title IN ('Amalfi Coast Cliffside Morning', 'Kyoto Moss Temple Pathway', 'Moroccan Riad Courtyard Pool', 'Lisbon Tram & Cobblestone Alley');

INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'food'
WHERE p.Title IN ('Artisan Sourdough & Fig Tartine', 'Matcha Whisking Ritual', 'Rustic Roasted Tomato Pasta', 'Citrus & Rosemary Olive Oil Cake');

INSERT IGNORE INTO PinCategories (PinID, CategoryID)
SELECT p.PinID, c.CategoryID FROM Pins p JOIN Categories c ON LOWER(REPLACE(c.CategoryName, ' ', '')) = 'art'
WHERE p.Title IN ('Textured Plaster Abstract Canvas', 'Terracotta Gouache Still Life', 'Sculptural Clay Bust Study', 'Charcoal Figure Gesture Drawing');
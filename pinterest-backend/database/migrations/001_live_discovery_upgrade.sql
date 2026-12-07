-- PINSPIRE Live Discovery Feed upgrade
-- Run this ONCE in phpMyAdmin after selecting PinterestFeedDB.
-- Existing pins are labelled as seed content; new user/Pixabay content is labelled by the API.

ALTER TABLE Pins
    ADD COLUMN SourceProvider VARCHAR(24) NOT NULL DEFAULT 'seed' AFTER IsActive,
    ADD COLUMN ExternalID VARCHAR(100) NULL AFTER SourceProvider,
    ADD COLUMN AttributionName VARCHAR(150) NULL AFTER ExternalID,
    ADD COLUMN AttributionURL VARCHAR(500) NULL AFTER AttributionName;

-- Prevent the same provider image from being imported more than once.
-- Multiple ordinary/seed pins can keep ExternalID = NULL.
CREATE UNIQUE INDEX uq_pins_provider_external_id
    ON Pins (SourceProvider, ExternalID);

CREATE INDEX idx_pins_created_pin
    ON Pins (CreatedAt, PinID);

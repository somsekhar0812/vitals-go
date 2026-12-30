import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient, SlotStatus, VerificationStatus } from "@prisma/client";

/** Matches the API's scrypt password hash format. */
function hashPassword(value) {
  const salt = randomBytes(16);
  const hash = scryptSync(value, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

// Set these in apps/api/.env (12+ characters). Without them, new sample accounts
// get a random password that is printed once, and existing ones are left alone.
const newPasswords = [];
function samplePassword(setting, account) {
  const chosen = process.env[setting];
  if (chosen && chosen.length < 12) throw new Error(`${setting} must be at least 12 characters.`);
  if (chosen) {
    const passwordHash = hashPassword(chosen);
    return { create: { passwordHash }, update: { passwordHash } };
  }
  const generated = randomBytes(12).toString("base64url");
  newPasswords.push({ account, password: generated });
  return { create: { passwordHash: hashPassword(generated) }, update: {} };
}

// Provider (hospital) and property staff accounts for the pilot fixtures, so the
// portals can be signed into during development. Synthetic accounts only.
const providerStaff = [
  { email: "provider@harborview.sample.vitalsgo.test", hospitalId: "10000000-0000-4000-8000-000000000001", role: "MANAGER" },
  { email: "provider@lotusgrove.sample.vitalsgo.test", hospitalId: "10000000-0000-4000-8000-000000000002", role: "MANAGER" },
  { email: "provider@sattvacare.sample.vitalsgo.test", hospitalId: "10000000-0000-4000-8000-000000000003", role: "MANAGER" },
];
const propertyStaff = [
  { email: "staff@groveresidency.sample.vitalsgo.test", accommodationId: "40000000-0000-4000-8000-000000000002", role: "MANAGER" },
];

/**
 * Synthetic development seed for VitalsGo.
 *
 * Every record created here is a clearly-labelled SAMPLE fixture for UI and
 * integration development only. It is NOT verified provider data and must never
 * be presented to end users as a real, bookable facility. The traveler clients
 * also surface a persistent "synthetic / demo" notice.
 *
 * The seed is idempotent: it uses fixed UUIDs and upserts, so re-running it will
 * not create duplicates. It only ever touches these synthetic fixtures.
 */

const prisma = new PrismaClient();

const TIMEZONE = "Asia/Kolkata";
const PILOT_CITY = "Mumbai";
const SLOT_DAYS_AHEAD = 21;
const SLOT_HOURS_IST = [9, 10, 11, 14, 15, 16]; // start-of-hour slots, 30 min each

const specialties = [
  { id: "30000000-0000-4000-8000-000000000001", name: "Cardiology", description: "Heart and vascular care." },
  { id: "30000000-0000-4000-8000-000000000002", name: "Orthopaedics", description: "Bones, joints and mobility." },
  { id: "30000000-0000-4000-8000-000000000003", name: "General Medicine", description: "Primary and internal medicine." },
  { id: "30000000-0000-4000-8000-000000000004", name: "Paediatrics", description: "Care for infants and children." },
  { id: "30000000-0000-4000-8000-000000000005", name: "Dermatology", description: "Skin, hair and nails." },
  { id: "30000000-0000-4000-8000-000000000006", name: "Women's Health", description: "Gynaecology and maternal care." },
];

const hospitals = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Harborview Medical Centre (Sample)",
    description: "SAMPLE record for development. A welcoming multispecialty centre with coordinated outpatient care.",
    address: "12 Hill Road, Bandra West",
    city: PILOT_CITY,
    phone: "+91 80 4000 0001",
    email: "contact@harborview.sample.vitalsgo.test",
    facilities: ["Wheelchair access", "In-house pharmacy", "Diagnostics lab", "Parking"],
    services: ["Cardiology", "Orthopaedics", "General Medicine", "Diagnostics"],
    doctors: [
      { id: "20000000-0000-4000-8000-000000000001", name: "Dr. Asha Rao", specialty: "Cardiology", qualifications: "MBBS, MD (Cardiology)", languages: ["English", "Kannada", "Hindi"], fee: "800.00" },
      { id: "20000000-0000-4000-8000-000000000002", name: "Dr. Vikram Nair", specialty: "Orthopaedics", qualifications: "MBBS, MS (Ortho)", languages: ["English", "Hindi"], fee: "750.00" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    name: "Lotus Grove Hospital (Sample)",
    description: "SAMPLE record for development. A modern care team offering consultations, diagnostics and follow-up support.",
    address: "45 Linking Road, Andheri West",
    city: PILOT_CITY,
    phone: "+91 80 4000 0002",
    email: "contact@lotusgrove.sample.vitalsgo.test",
    facilities: ["24x7 emergency", "In-house pharmacy", "Imaging"],
    services: ["Cardiology", "General Medicine", "Dermatology"],
    doctors: [
      { id: "20000000-0000-4000-8000-000000000003", name: "Dr. Meera Iyer", specialty: "General Medicine", qualifications: "MBBS, MD (Internal Medicine)", languages: ["English", "Tamil", "Kannada"], fee: "600.00" },
      { id: "20000000-0000-4000-8000-000000000004", name: "Dr. Sanjay Gupta", specialty: "Dermatology", qualifications: "MBBS, MD (Dermatology)", languages: ["English", "Hindi"], fee: "700.00" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    name: "Sattva Care Clinic (Sample)",
    description: "SAMPLE record for development. A neighbourhood clinic focused on thoughtful primary and preventive care.",
    address: "8 Powai Lake Road, Powai",
    city: PILOT_CITY,
    phone: "+91 80 4000 0003",
    email: "contact@sattvacare.sample.vitalsgo.test",
    facilities: ["Wheelchair access", "Paediatric ward"],
    services: ["General Medicine", "Paediatrics", "Women's Health"],
    doctors: [
      { id: "20000000-0000-4000-8000-000000000005", name: "Dr. Priya Menon", specialty: "Paediatrics", qualifications: "MBBS, DCH", languages: ["English", "Malayalam", "Kannada"], fee: "550.00" },
      { id: "20000000-0000-4000-8000-000000000006", name: "Dr. Neha Sharma", specialty: "Women's Health", qualifications: "MBBS, MS (OBG)", languages: ["English", "Hindi"], fee: "650.00" },
    ],
  },
];

const accommodations = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    name: "Seaside Rest Inn (Sample)",
    category: "hotel",
    description: "SAMPLE listing for development. Comfortable rooms near the care district.",
    address: "22 Marine Drive, Churchgate",
    amenities: ["Wi-Fi", "Breakfast", "Air conditioning"],
    rooms: [
      { name: "Standard Twin", capacity: 2, rate: "4200.00" },
      { name: "Deluxe", capacity: 3, rate: "6100.00" },
    ],
  },
  {
    id: "40000000-0000-4000-8000-000000000002",
    name: "Grove Residency (Sample)",
    category: "guesthouse",
    description: "SAMPLE listing for development. Quiet guesthouse close to the pilot hospitals.",
    address: "9 Turner Road, Bandra West",
    amenities: ["Wi-Fi", "Kitchenette"],
    rooms: [
      { name: "Queen Room", capacity: 2, rate: "3500.00" },
      { name: "Family Room", capacity: 3, rate: "5200.00" },
    ],
  },
];

const operatingHours = {
  mon: "09:00-18:00",
  tue: "09:00-18:00",
  wed: "09:00-18:00",
  thu: "09:00-18:00",
  fri: "09:00-18:00",
  sat: "09:00-13:00",
  sun: "Closed",
};

function istDate(dayOffset, hour) {
  const now = new Date();
  // Current date in IST (YYYY-MM-DD), then add the offset.
  const istToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const base = new Date(`${istToday}T00:00:00+05:30`);
  base.setUTCDate(base.getUTCDate() + dayOffset);
  const y = base.getUTCFullYear();
  const m = String(base.getUTCMonth() + 1).padStart(2, "0");
  const d = String(base.getUTCDate()).padStart(2, "0");
  const hh = String(hour).padStart(2, "0");
  return new Date(`${y}-${m}-${d}T${hh}:00:00+05:30`);
}

function istDateString(dayOffset) {
  const now = new Date();
  const istToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const base = new Date(`${istToday}T00:00:00+05:30`);
  base.setUTCDate(base.getUTCDate() + dayOffset);
  const y = base.getUTCFullYear();
  const m = String(base.getUTCMonth() + 1).padStart(2, "0");
  const d = String(base.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function upsertSampleUser(email, setting) {
  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  const password = exists && !process.env[setting] ? { update: {} } : samplePassword(setting, email);
  if (exists) return prisma.user.update({ where: { email }, data: { ...password.update, status: "ACTIVE" } });
  return prisma.user.create({ data: { email, ...password.create, status: "ACTIVE" } });
}

async function main() {
  // Sample logins and hospitals must never reach a live service by accident.
  if (!/@(localhost|127\.0\.0\.1|\[::1\]|postgres)(:|\/)/.test(process.env.DATABASE_URL ?? "") && process.env.ALLOW_SAMPLE_DATA !== "yes") {
    throw new Error("This database is not on this computer. Set ALLOW_SAMPLE_DATA=yes only if it is a test site that should show sample hospitals.");
  }
  console.log("Seeding SYNTHETIC development fixtures (clearly-labelled sample data only)...");

  const specialtyIdByName = new Map();
  for (const s of specialties) {
    // Matched by name: migrations already add common specialties with their own IDs.
    const { id } = await prisma.specialty.upsert({
      where: { name: s.name },
      update: { description: s.description },
      create: { id: s.id, name: s.name, description: s.description },
    });
    specialtyIdByName.set(s.name, id);
  }

  let doctorCount = 0;
  let slotCount = 0;

  for (const h of hospitals) {
    await prisma.hospital.upsert({
      where: { id: h.id },
      update: {
        name: h.name,
        isSample: true,
        description: h.description,
        address: h.address,
        city: h.city,
        country: "India",
        phone: h.phone,
        email: h.email,
        verificationStatus: VerificationStatus.VERIFIED,
        operatingHours,
        facilities: h.facilities,
      },
      create: {
        id: h.id,
        name: h.name,
        isSample: true,
        description: h.description,
        address: h.address,
        city: h.city,
        country: "India",
        phone: h.phone,
        email: h.email,
        verificationStatus: VerificationStatus.VERIFIED,
        operatingHours,
        facilities: h.facilities,
      },
    });

    // Services (unique per [hospitalId, name]).
    for (const serviceName of h.services) {
      const specialtyId = specialtyIdByName.get(serviceName) ?? null;
      await prisma.hospitalService.upsert({
        where: { hospitalId_name: { hospitalId: h.id, name: serviceName } },
        update: { specialtyId, isAvailable: true },
        create: { hospitalId: h.id, name: serviceName, specialtyId, isAvailable: true, description: `${serviceName} outpatient services (sample).` },
      });
    }

    for (const doc of h.doctors) {
      const specialtyId = specialtyIdByName.get(doc.specialty) ?? null;
      await prisma.doctor.upsert({
        where: { id: doc.id },
        update: {
          hospitalId: h.id,
          specialtyId,
          name: doc.name,
          qualifications: doc.qualifications,
          biography: `${doc.name} is a sample practitioner record used for development only.`,
          languages: doc.languages,
          consultationType: "In-person",
          consultationFee: doc.fee,
          status: VerificationStatus.VERIFIED,
        },
        create: {
          id: doc.id,
          hospitalId: h.id,
          specialtyId,
          name: doc.name,
          qualifications: doc.qualifications,
          biography: `${doc.name} is a sample practitioner record used for development only.`,
          languages: doc.languages,
          consultationType: "In-person",
          consultationFee: doc.fee,
          status: VerificationStatus.VERIFIED,
        },
      });
      doctorCount += 1;

      // Appointment slots for each of the next SLOT_DAYS_AHEAD days.
      for (let day = 1; day <= SLOT_DAYS_AHEAD; day += 1) {
        for (const hour of SLOT_HOURS_IST) {
          const startsAt = istDate(day, hour);
          const endsAt = new Date(startsAt.getTime() + 30 * 60 * 1000);
          await prisma.appointmentSlot.upsert({
            where: { doctorId_startsAt_endsAt: { doctorId: doc.id, startsAt, endsAt } },
            update: {}, // never reset a slot that may already be BOOKED by a dev appointment
            create: {
              doctorId: doc.id,
              startsAt,
              endsAt,
              timezone: TIMEZONE,
              status: SlotStatus.AVAILABLE,
            },
          });
          slotCount += 1;
        }
      }
    }
  }

  // Synthetic accommodation inventory (clearly-labelled sample listings).
  let roomCount = 0;
  for (const property of accommodations) {
    await prisma.accommodation.upsert({
      where: { id: property.id },
      update: {
        name: property.name,
        category: property.category,
        description: property.description,
        address: property.address,
        city: PILOT_CITY,
        country: "India",
        verificationStatus: VerificationStatus.VERIFIED,
        amenities: property.amenities,
      },
      create: {
        id: property.id,
        name: property.name,
        category: property.category,
        description: property.description,
        address: property.address,
        city: PILOT_CITY,
        country: "India",
        verificationStatus: VerificationStatus.VERIFIED,
        amenities: property.amenities,
      },
    });

    for (const room of property.rooms) {
      const existing = await prisma.roomType.findUnique({
        where: { propertyId_name: { propertyId: property.id, name: room.name } },
      });
      const roomType = existing
        ? await prisma.roomType.update({
            where: { id: existing.id },
            data: { capacity: room.capacity, description: `${room.name} (sample)` },
          })
        : await prisma.roomType.create({
            data: {
              propertyId: property.id,
              name: room.name,
              capacity: room.capacity,
              description: `${room.name} (sample)`,
              amenities: property.amenities,
            },
          });
      roomCount += 1;

      // One indicative rate and 30 days of sample inventory.
      const startsOn = new Date(`${istDateString(0)}T00:00:00.000Z`);
      const endsOn = new Date(`${istDateString(60)}T00:00:00.000Z`);
      const existingRate = await prisma.propertyRate.findFirst({
        where: { roomTypeId: roomType.id, startsOn },
      });
      if (!existingRate) {
        await prisma.propertyRate.create({
          data: {
            roomTypeId: roomType.id,
            startsOn,
            endsOn,
            amount: room.rate,
            currency: "INR",
            taxIncluded: false,
          },
        });
      }
      for (let day = 0; day < 30; day += 1) {
        const date = new Date(`${istDateString(day)}T00:00:00.000Z`);
        await prisma.roomInventory.upsert({
          where: { roomTypeId_date: { roomTypeId: roomType.id, date } },
          update: {},
          create: { roomTypeId: roomType.id, date, availableCount: 5 },
        });
      }
    }
  }

  // Staff accounts + organization memberships for the portals.
  let staffCount = 0;
  for (const staff of providerStaff) {
    const user = await upsertSampleUser(staff.email, "SAMPLE_STAFF_PASSWORD");
    await prisma.providerMembership.upsert({
      where: { userId_hospitalId: { userId: user.id, hospitalId: staff.hospitalId } },
      update: { role: staff.role },
      create: { userId: user.id, hospitalId: staff.hospitalId, role: staff.role },
    });
    staffCount += 1;
  }
  for (const staff of propertyStaff) {
    const user = await upsertSampleUser(staff.email, "SAMPLE_STAFF_PASSWORD");
    await prisma.providerMembership.upsert({
      where: { userId_accommodationId: { userId: user.id, accommodationId: staff.accommodationId } },
      update: { role: staff.role },
      create: { userId: user.id, accommodationId: staff.accommodationId, role: staff.role },
    });
    staffCount += 1;
  }

  // Golden-path traveler account for demos (idempotent). Synthetic account only.
  const demoTraveler = await upsertSampleUser("demo@vitalsgo.test", "SAMPLE_TRAVELER_PASSWORD");
  await prisma.travelerProfile.upsert({
    where: { userId: demoTraveler.id },
    update: { fullName: "Demo Traveler" },
    create: { userId: demoTraveler.id, fullName: "Demo Traveler", language: "en" },
  });

  console.log(
    `Done. Synthetic fixtures ready: ${hospitals.length} hospitals, ${doctorCount} doctors, ` +
      `${specialties.length} specialties, up to ${slotCount} slots (next ${SLOT_DAYS_AHEAD} days), ` +
      `${accommodations.length} properties, ${roomCount} room types, ${staffCount} staff accounts.`,
  );
  for (const { account, password } of newPasswords) console.log(`New sample login: ${account} / ${password}`);
  console.log("Reminder: these are SAMPLE records, not verified or bookable providers.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

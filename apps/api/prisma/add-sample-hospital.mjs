/**
 * Adds test hospitals in Mumbai and Bengaluru, labelled as samples everywhere
 * travelers see them, each with two made-up doctors and 30 days of appointment
 * times. No logins are created.
 *
 * It only ever adds. Run it again to add later times; bookings and existing
 * records are left as they are.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const TIMEZONE = "Asia/Kolkata";
const DAY_MS = 86_400_000;
const DAYS = 30;
const HOURS = [10, 11, 12, 15, 16, 17];
const hospitals = [
  {
    id: "10000000-0000-4000-8000-000000000009",
    name: "VitalsGo Test Hospital (Sample)",
    city: "Mumbai",
    doctors: [
      { id: "20000000-0000-4000-8000-000000000091", name: "Dr. Sample One", specialty: "General Medicine", consultationFee: "500.00" },
      { id: "20000000-0000-4000-8000-000000000092", name: "Dr. Sample Two", specialty: "Cardiology", consultationFee: "800.00" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000010",
    name: "VitalsGo Bengaluru Test Hospital (Sample)",
    city: "Bengaluru",
    doctors: [
      { id: "20000000-0000-4000-8000-000000000101", name: "Dr. Sample Three", specialty: "General Medicine", consultationFee: "600.00" },
      { id: "20000000-0000-4000-8000-000000000102", name: "Dr. Sample Four", specialty: "Orthopaedics", consultationFee: "900.00" },
    ],
  },
];

const prisma = new PrismaClient();
async function add({ id: HOSPITAL_ID, name: hospitalName, city, doctors }) {
  const added = await prisma.$transaction(async (tx) => {
    const existing = await tx.hospital.findUnique({ where: { id: HOSPITAL_ID }, select: { isSample: true } });
    if (existing && !existing.isSample) throw new Error("This hospital is no longer marked as a sample. Nothing was changed.");
    if (!existing) {
      const specialties = await tx.specialty.findMany({ where: { name: { in: doctors.map((doctor) => doctor.specialty) } } });
      const specialtyId = (name) => {
        const found = specialties.find((specialty) => specialty.name === name);
        if (!found) throw new Error(`The ${name} specialty is missing. Run the database migrations first.`);
        return found.id;
      };
      await tx.hospital.create({
        data: {
          id: HOSPITAL_ID,
          name: hospitalName,
          description: "SAMPLE for testing VitalsGo. This is not a real hospital and no real visit can be booked.",
          address: "Sample address, not a real place",
          city,
          country: "India",
          isSample: true,
          verificationStatus: "VERIFIED",
          services: { create: doctors.map(({ specialty }) => ({ name: specialty, specialtyId: specialtyId(specialty) })) },
          doctors: {
            create: doctors.map(({ specialty, ...doctor }) => ({
              ...doctor,
              specialtyId: specialtyId(specialty),
              biography: "SAMPLE doctor for testing. Not a real person.",
              languages: ["English", "Hindi"],
              consultationType: "In-person",
              status: "VERIFIED",
            })),
          },
        },
      });
    }
    const present = await tx.doctor.findMany({ where: { hospitalId: HOSPITAL_ID, id: { in: doctors.map(({ id }) => id) } }, select: { id: true } });
    const slots = [];
    for (const { id: doctorId } of present) {
      for (let day = 1; day <= DAYS; day += 1) {
        const date = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date(Date.now() + day * DAY_MS));
        for (const hour of HOURS) {
          const startsAt = new Date(`${date}T${hour}:00:00+05:30`);
          slots.push({ doctorId, startsAt, endsAt: new Date(startsAt.getTime() + 30 * 60_000), timezone: TIMEZONE });
        }
      }
    }
    const { count } = await tx.appointmentSlot.createMany({ data: slots, skipDuplicates: true });
    return { hospital: existing ? "already there" : "added", doctors: present.length, newTimes: count };
  }, { maxWait: 30_000, timeout: 60_000 });
  console.log(`${hospitalName}: ${added.hospital}. Doctors: ${added.doctors}. New appointment times: ${added.newTimes}.`);
}

try {
  for (const hospital of hospitals) await add(hospital);
} finally {
  await prisma.$disconnect();
}

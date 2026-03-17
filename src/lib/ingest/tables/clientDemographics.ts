import {
  parseCsvBuffer,
  parseBool,
  parseDate,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestClientDemographics(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE client_demographics RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:                  r["branch_id"] ?? "",
      clientId:                  r["client_id"] ?? "",
      referenceNumber:           r["reference_number"] || null,
      gender:                    r["gender"] || null,
      salutation:                r["salutation"] || null,
      surname:                   r["surname"] || null,
      givenName:                 r["given_name"] || null,
      initial:                   r["initial"] || null,
      birthdate:                 parseDate(r["birthdate"]),
      healthCardNo:              r["health_card_no"] || null,
      unit:                      r["unit"] || null,
      streetNo:                  r["street_no"] || null,
      streetName:                r["street_name"] || null,
      city:                      r["city"] || null,
      provinceName:              r["province_name"] || null,
      countryName:               r["country_name"] || null,
      postalCode:                r["postal_code"] || null,
      emailAddress:              r["email_address"] || null,
      homeTelephoneNo:           r["home_telephone_no"] || null,
      mobileTelephoneNo:         r["mobile_telephone_no"] || null,
      workTelephoneNo:           r["work_telephone_no"] || null,
      status:                    r["status"] || null,
      statusId:                  r["status_id"] || null,
      practitioner:              r["practitioner"] || null,
      tripName:                  r["trip_name"] || null,
      referrerType:              r["referrer_type"] || null,
      referralSource:            r["referral_source"] || null,
      doNotText:                 parseBool(r["do_not_text"]),
      doNotEmail:                parseBool(r["do_not_email"]),
      doNotMail:                 parseBool(r["do_not_mail"]),
      doNotSendCommercial:       parseBool(r["do_not_send_commercial_messages"]),
      doNotRequestReview:        parseBool(r["do_not_request_online_review"]),
      cashSalesOnly:             parseBool(r["cash_sales_only"]),
      quickAdd:                  parseBool(r["quick_add"]),
      quickAddCreatedTime:       parseDate(r["quick_add_created_time"]),
      note:                      r["note"] || null,
      createdTime:               parseDate(r["created_time"]),
      modifiedTime:              parseDate(r["modified_time"]),
    }),
    async (batch) => {
      await prisma.clientDemographic.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

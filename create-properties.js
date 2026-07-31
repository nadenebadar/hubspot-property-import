require("dotenv").config();

const hubspot = require("@hubspot/api-client");
const XLSX = require("xlsx");

const CONCURRENCY = 5;


// HubSpot client

// HubSpot client

const hubspotClient = new hubspot.Client({
  accessToken: process.env.HUBSPOT_ACCESS_TOKEN,

  limiterOptions: {
    minTime: 1000 / 9,
    maxConcurrent: CONCURRENCY
  },

  numberOfApiCallRetries: 3
});



// Read Excel

const workbook = XLSX.readFile("./properties.xlsx");

const sheet =  workbook.Sheets[workbook.SheetNames[0]];

const rows =  XLSX.utils.sheet_to_json(sheet);



// Summary

let created = 0;
let skipped = 0;
let failed = 0;

// Concurrency runner

async function runWithConcurrency(
  items,
  concurrency,
  callback
) {

  const queue = [...items];


  const workers = Array.from(
    { length: concurrency },
    async () => {

      while (queue.length) {

        const item = queue.shift();

        await callback(item);

      }

    }
  );


  await Promise.all(workers);

}

// Convert options:
// Solo / Team-run / MCN
//
// Into HubSpot options

function parseOptions(options) {

  if (!options) {
    return [];
  }


  return String(options)
    .split("/")
    .map(item => item.trim())
    .filter(Boolean)
    .map((item, index) => ({

      label: item,

      value: item,

      displayOrder: index,

      hidden: false

    }));

}



// Check existing property

async function propertyExists(
  objectType,
  internalName
) {

  try {

    await hubspotClient.crm.properties.coreApi.getByName(
      objectType,
      internalName
    );

    return true;


  } catch (error) {


    if (
      error.statusCode === 404 ||
      error.code === 404
    ) {

      return false;

    }


    throw error;

  }

}



// Create property

async function createProperty(row) {


  try {

    // Check existing

    const exists =
      await propertyExists(
        row.objectType,
        row.internalName
      );


    if (exists) {


      console.log(
        `⏭ Exists: ${row.internalName}`
      );


      skipped++;

      return;

    }



    // Property payload

    const property = {
      groupName:row.groupName,
      name:row.internalName,
      label:row.label,
      description:row.description || "",
      type:row.type,
      fieldType:row.fieldType
    };



    // Add enumeration options
    if (String(row.externalOptions).toUpperCase() === "TRUE") {
        property.externalOptions = true;
        property.referencedObjectType = row.referencedObjectType;
    } else if (row.type === "enumeration") {
        property.options = parseOptions(row.options);
    }

    // Add calculationFormula when formula has a value
    if ( row.formula && String(row.formula).trim() !== "" ) {
        property.calculationFormula = String(row.formula).trim();
    }

    // set unique when hasUniqueValue is TRUE
    if (String(row.hasUniqueValue).toUpperCase() === "TRUE") {
        property.hasUniqueValue = true;
    }

    


    await hubspotClient.crm.properties.coreApi.create(

      row.objectType,

      property

    );



    console.log(
      `✅ Created: ${row.internalName}`
    );


    created++;


  } catch(error) {


    failed++;


    console.log(
      `❌ Failed: ${row.internalName}`
    );


    if (error.body) {

      console.log(
        JSON.stringify(
          error.body,
          null,
          2
        )
      );

    } else {

      console.log(
        error.message
      );

    }

  }

}



// Execute

(async () => {


  await runWithConcurrency(
    rows,
    CONCURRENCY,
    createProperty
  );


  console.log(
    "\n======================"
  );

  console.log(
    "Import Complete"
  );

  console.log(
    "======================"
  );


  console.log(
    `Created : ${created}`
  );


  console.log(
    `Skipped : ${skipped}`
  );


  console.log(
    `Failed  : ${failed}`
  );


})();

// --------upComingTripAlert--------------------
"use strict";
//# sourceMappingURL=index.js.map'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.upComingTripAlert = void 0;
const cron = require("node-cron");
// const db = require("./firebase");
const { Timestamp } = require("firebase-admin/firestore");
const { log } = require("firebase-functions/logger");
const axios = require("axios");
const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
// Example Task: Maintenance Schedule Logic
const MSG91_API_KEY = "417710Am1SthGXxp65f990aeP1";
const SMS_SENDER_ID = "HMYDFS";
const INTEGRATED_WHATSAPP_NUMBER = "919082858532";
// const upComingTrip = async () => {
exports.upComingTripAlert = functions.pubsub
  .schedule("0 0 * * *") // Runs every 24 hour 
  .timeZone("Asia/Kolkata")
  .onRun(async (context) => {
    try {
      const accountsSnapshot = await db.collection("accounts").get();
      const notificationsnapshot = await db
        .collection("notificationMaster")
        .get();
      const notificationMaster = notificationsnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      const matchedDoc = notificationMaster.find(
        (doc) => doc?.["notificationName"] === "UpComing Trip Alert"
      );
      const notificationId = matchedDoc?.["id"] || null;
      for (const accountDoc of accountsSnapshot.docs) {
        const accountId = accountDoc.id;
          console.log("notificationId", notificationId);
        //   console.log("accountId", accountId);
        await scheduleTrip(accountId, notificationId);
      }
      // await scheduleTrip("3BYN9zSrH2DszF7SZHar", notificationId);
      return null;
    } catch (error) {
      console.error("❌ Error in maintenance schedule:", error);
    }
  }
);

async function scheduleTrip(accountId, notificationId) {
  const todayMid = new Date();
  todayMid.setHours(0, 0, 0, 0);

  const next15Mid = new Date(todayMid);
  next15Mid.setDate(todayMid.getDate() + 15);

  const upcoming15Days = [];
  const upcomingTomorrow = [];
  let upcomingMessage;
  console.log("upComingTrip accountId", accountId);

  const vehicleSnap = await db
    .collection(`accounts/${accountId}/vehicleMaster`)
    .get();

  const vehicleMap = {};
  vehicleSnap.docs.forEach((doc) => {
    const data = doc.data();
    vehicleMap[doc.id] = data.numberPlate || doc.id;
  });

  // console.log("vehicleMap", vehicleMap);

  const scheduleSnapshot = await db
    .collection(`accounts/${accountId}/tripSchedule`)
    .where("isSampleMode", "in", ["Off", "both"])
    .get();

  const scheduleData = scheduleSnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  // 2) notificationRecipient
  const notificationRecipientSnapshot = await db
    .collection(`accounts/${accountId}/notificationRecipient`)
    .get();

  const notificationRecipient = notificationRecipientSnapshot.docs.map(
    (doc) => ({
      id: doc.id,
      ...doc.data(),
    })
  );

  scheduleData.forEach((doc) => {
    const raw = doc.startDate;
    const startDate = raw instanceof Timestamp ? raw.toDate() : raw;
    if (startDate > todayMid && startDate <= next15Mid) {
      upcoming15Days.push(doc);
    }
  });

  const notificationRecipientUsers =
    notificationRecipient?.[0]?.["notificationRecipientUsers"] || [];
  const notificationRecipientRoles =
    notificationRecipient?.[0]?.["notificationRecipientRoles"] || [];

  const roleList = notificationRecipientRoles.filter(
    (x) => x.notificationId == notificationId
  );

  // 1) Fetch the entire roleUserAssociation sub‑collection
  const roleUserAssocSnapshot = await db
    .collection(`accounts/${accountId}/roleUserAssociation`)
    .get();

  // 2) Map each document into { id, …data }
  const roleUserAssociation = roleUserAssocSnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  const roleUserList = Array.from(
    new Map(
      roleUserAssociation
        .filter((x) =>
          roleList.map((y) => y.userIdOrRoleId).includes(x?.["RoleID"])
        )
        .map((x) => [x?.["UserID"], x])
    ).values()
  );

  const userList = Array.from(
    new Map(
      notificationRecipientUsers
        .filter((x) => x.notificationId === notificationId)
        .map((x) => [x.userIdOrRoleId, x]) // Map by userIdOrRoleId
    ).values()
  );

  const existingUserIds = new Set(roleUserList.map((x) => x?.["UserID"]));
  const filteredUserList = userList.filter(
    (x) => !existingUserIds.has(x.userIdOrRoleId)
  );

  if (upcoming15Days.length > 0) {
    upcomingMessage = formatRenewalData(upcoming15Days, "upcoming", vehicleMap);
    console.log("upcomingMessage", upcomingMessage);
  }

  if (roleList && roleUserList) {
    roleUserList.forEach((x) => {
      const roleId = x?.["RoleID"];
      const userId = x?.["UserID"];
      roleList.forEach((y) => {
        if (y.userIdOrRoleId === roleId) {
          let data = {
            notificationId: y.notificationId,
            userIdOrRoleId: userId,
            allowDashboard: y.allowDashboard,
            allowSMS: y.allowSMS,
            allowEmail: y.allowEmail,
            allowWhatsApp: y.allowWhatsApp,
            userOrRole: y.userOrRole,
          };
          if (
            upcomingMessage.length > 0
          ) {
            sendNotification(data, accountId, upcomingMessage);
          }
        }
      });
    });
  }
  if (filteredUserList.length > 0) {
    filteredUserList.forEach((y) => {
      if (
        upcomingMessage?.length > 0
      ) {
        sendNotification(y, accountId, upcomingMessage);
      }
    });
  }
}
/* */
async function sendNotification(data, accountId, upcomingMessage) {
  if (data.allowWhatsApp) {
    // 1) Query for documents where uid matches
    const employeeSnapshot = await db.collection(`accounts/${accountId}/employeeMaster`)
      .where("uid", "==", data.userIdOrRoleId)
      .get();

    // 2) Map into plain objects with their IDs
    const employeeDetail = employeeSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    let contactNumber =
      employeeDetail[0]?.["contactNumber1"] ??
      employeeDetail[0]?.["contactNumber2"] ??
      null;
    console.log("employeeDetail contactNumber", contactNumber);
    console.log("employeeDetail upcomingMessage", upcomingMessage);
    await sendWhatsAppNotification(contactNumber, upcomingMessage);
  }
}
/* */
async function sendWhatsAppNotification(phoneNumber, upcomingMessage) {
  // const variable1 = 'MH022001: PUC - upcoming trip on (10/04/2025) | MH022991: PUC - upcoming trip on (11/04/2025), Green-Certificate - upcoming trip on (09/04/2025)';
  const options = {
    method: "POST",
    url: "https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/",
    headers: {
      authkey: MSG91_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    data: {
      integrated_number: INTEGRATED_WHATSAPP_NUMBER,
      content_type: "template",
      payload: {
        type: "template",
        messaging_product: "whatsapp",
        template: {
          name: "upcoming_trips_notification",
          language: {
            code: "en_US",
            policy: "deterministic",
          },
          to_and_components: [
            {
              to: [phoneNumber],
              components: {
                body_1: {
                  type: "text",
                  value: upcomingMessage || "No documents due tomorrow.",
                },
              },
            },
          ],
        },
      },
    },
  };

  try {
    const { data } = await axios.request(options);
    console.log(`WhatsApp sent to ${phoneNumber}`, data);
    return data;
  } catch (error) {
    console.error(
      `WhatsApp failed for ${phoneNumber}`,
      error.response?.data || error.message
    );
    throw error;
  }
}
/* */
function formatRenewalData(data, type, vehicleMap) {
  if (!data?.length) return "";
  // Group documents by vehicle number using the vehicleMap and docMasterMap
  const grouped = {};
  //   console.log("data",data);

  data.forEach((doc) => {
    const vehicleId = doc.vehicleId || "Unknown";
    const vehicleNumber = vehicleMap[vehicleId] || vehicleId;

    // Parse the renewal date (works with either Firestore Timestamps or Date objects)
    const rawDate = doc.startDate?.toDate?.() || new Date(doc.startDate);
    const dateStr = formatDate(rawDate); // e.g. "15/04/2025"

    let status = "";
    if (type === "upcoming") {
      status = `- upcoming trip on [${dateStr}]`;
    }

    // Group by vehicleNumber (the value from vehicleMap)
    if (!grouped[vehicleNumber]) {
      grouped[vehicleNumber] = [];
    }
    grouped[vehicleNumber].push(` ${doc.title} ${status}`);
  });

  // Assemble the final message.
  // Each vehicle group starts with the vehicle number on a new line,
  // followed by each document detail on its own new line.
  // Groups are separated by a blank line.
  const parts = [];
  for (const [vehicleNumber, details] of Object.entries(grouped)) {
    const groupMessage = `(${vehicleNumber}) . ${details.join(", ")}`;
    parts.push(groupMessage);
  }
  return parts.join(" | ");
}
/* */
function formatDate(date) {
  return `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}/${date.getFullYear()}`;
}

// // Schedule to run every 1 minute

// cron.schedule("* * * * *", upComingTrip);

// module.exports = upComingTrip;


// ---------------------------dailyRenewalCheck

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dailyRenewalCheck = void 0;

const admin = require("firebase-admin");
const axios = require('axios');
const cors = require('cors')({ origin: true });
const functions = require("firebase-functions/v1");

const { getFirestore } = require('firebase-admin/firestore');

const { PubSub } = require('@google-cloud/pubsub');
 admin.initializeApp(); 
 const pubsub = new PubSub(); 


// const MSG91_API_KEY = '417710Am1SthGXxp65f990aeP1'; 
// const SMS_SENDER_ID = 'HMYDFS'; 
// const INTEGRATED_WHATSAPP_NUMBER = '919082858532'; 

exports.dailyRenewalCheck = functions.pubsub.schedule('0 0 * * *') // Runs at every 24 hours
  .timeZone('Asia/Kolkata')
  .onRun(async (context) => {
    const db = admin.firestore();
    const now = new Date();

   // Normalize to midnight
    const today = new Date(now.toDateString()); // e.g. "Wed Apr 16 2025"
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const upcoming15 = new Date(today);
    upcoming15.setDate(today.getDate() + 15);

    try {
      const accountsSnapshot = await db.collection("accounts").get();

      for (const accountDoc of accountsSnapshot.docs) {
        const accountId = accountDoc.id;
        const phoneNumber = accountDoc.data()?.contactNumber || "917400249777";

        const docMasterSnap  = await db.collection(`accounts/${accountId}/documentMaster`).get();
        const vehicleSnap  = await db.collection(`accounts/${accountId}/vehicleMaster`).get();

         const docMasterMap = {};
        docMasterSnap.docs.forEach(doc => {
          const data = doc.data();
          docMasterMap[doc.id] = data.title || doc.id;
        });

        const vehicleMap = {};
        vehicleSnap.docs.forEach(doc => {
          const data = doc.data();
          vehicleMap[doc.id] = data.numberPlate || doc.id;
        });

        const scheduleSnapshot = await db.collection(`accounts/${accountId}/documentSchedule`).get();

        // const recipients  = (await db.collection(`accounts/${accountId}/notificationRecipient`).get()).docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // const notificationPermission = recipients?.[0] ?? [];
        // console.log("recipients",recipients)
          // Log the complete array

        const upcomingTomorrow = [];
        const upcoming15Days = [];
        const expired = [];

        scheduleSnapshot.forEach(doc => {
          const data = doc.data();
          console.log(`ScheduleSnapshot Data for account: ${accountId}`,data);
            const renewalDate = data.nextRenewal?.toDate?.() || new Date(data.nextRenewal);
            const renewal = new Date(renewalDate.toDateString()); // normalize to date only

          // if (sameDay(renewalDate, tomorrow)) {
          //   console.log("✅ Matched tomorrow:", renewalDate, "==", tomorrow);
          //   upcomingTomorrow.push(data);
          // } else if (renewalDate > tomorrow && renewalDate <= upcoming15) {
          //   upcoming15Days.push(data);
          // } else if (renewalDate <= today) {
          //   expired.push(data);
          if (renewal > today && renewal <= tomorrow) {
            console.log("Matched tomorrow:", renewal, "==", tomorrow);
            upcomingTomorrow.push(data);
          } else if (renewal > today && renewal <= upcoming15) {
            upcoming15Days.push(data);
          } else if (renewal <= today) {
            expired.push(data);
          }
        });

        const tomorrowMessage = formatRenewalData(upcomingTomorrow, 'upcoming',docMasterMap, vehicleMap);
        const upcomingMessage = formatRenewalData(upcoming15Days, 'upcoming',docMasterMap, vehicleMap);
        const expiredMessage = formatRenewalData(expired, 'expired',docMasterMap, vehicleMap);

        if (tomorrowMessage || upcomingMessage || expiredMessage) {
          try {
            await sendWhatsApp(phoneNumber, tomorrowMessage, upcomingMessage, expiredMessage);
          } catch (err) {
            console.error(`❌ Failed to send WhatsApp to ${phoneNumber}`, err);
          }
        }
      }

      return null;
    } catch (error) {
      console.error("❌ Error in dailyRenewalCheck:", error);
      return null;
    }
  });

function sameDay(date1, date2) {
  return date1.toDateString() === date2.toDateString();
}


function getDaysAgo(pastDate) {
  const today = new Date();
  const diff = today - pastDate;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}



async function sendWhatsApp(phoneNumber, tomorrowMessage, upcomingMessage, expiredMessage) {
    // console.log("tomorrowMessage",tomorrowMessage)
    // console.log("upcomingMessage",upcomingMessage)
    // console.log("expiredMessage",expiredMessage)
  //   const variable1 = 'MH022001: PUC (15/04/2025) | MH022231: Licence (15/04/2025), PUC (15/04/2025), Green-Certificate (15/04/2025)';

  // const variable2 = 'MH024009: Green Certificate (20/04/2025), PUC (20/04/2025), Licence (18/04/2025)';
  // const variable3 = 'MH022001: PUC - expired 4 days ago (10/04/2025) | MH022991: PUC - expired 3 days ago (11/04/2025), Green-Certificate - expired 5 days ago (09/04/2025)';
  const options = {
    method: 'POST',
    url: 'https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/',
    headers: {
      authkey: MSG91_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json'
    },
    data: {
      integrated_number: INTEGRATED_WHATSAPP_NUMBER,
      content_type: 'template',
      payload: {
        type: 'template',
        messaging_product: 'whatsapp',
        template: {
          name: 'renewal',
          language: {
            code: 'en_US',
            policy: 'deterministic'
          },
          to_and_components: [
            {
              to: [phoneNumber],
              components: {
                body_1: {
                  type: 'text',
                  value: tomorrowMessage || 'No documents due tomorrow.'
                },
                body_2: {
                  type: 'text',
                  value: upcomingMessage || 'No documents due in next 15 days.'
                },
                body_3: {
                  type: 'text',
                  value: expiredMessage || 'No documents expired recently.'
                }
              }
            }
          ]
        }
      }
    }
  };

  try {
    const { data } = await axios.request(options);
    console.log(`✅ WhatsApp sent to ${phoneNumber}`, data);
    return data;
  } catch (error) {
    console.error(`❌ WhatsApp failed for ${phoneNumber}`, error.response?.data || error.message);
    throw error;
  }
}


function formatRenewalData(data, type, docMasterMap, vehicleMap) {
  if (!data?.length) return '';

  // Group documents by vehicle number using the vehicleMap and docMasterMap
  const grouped = {};

  data.forEach(doc => {
    const vehicleId = doc.vehicleId || 'Unknown';
    const docId = doc.docMasterId || 'Document';
    const vehicleNumber = vehicleMap[vehicleId] || vehicleId;
    const docName = docMasterMap[docId] || docId;

    // Parse the renewal date (works with either Firestore Timestamps or Date objects)
    const rawDate = doc.nextRenewal?.toDate?.() || new Date(doc.nextRenewal);
    const dateStr = formatDate(rawDate); // e.g. "15/04/2025"

    let status = '';
    if (type === 'upcoming') {
      status = `- due on [${dateStr}]`;
    } else {
      const diffDays = Math.floor((new Date().getTime() - rawDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 0) {
        status = `- expired today [${dateStr}]`;
      } else if (diffDays === 1) {
        status = `- expired 1 day ago [${dateStr}]`;
      } else if (diffDays <= 7) {
        status = `- expired ${diffDays} days ago [${dateStr}]`;
      } else {
        status = `- expired 7+ days ago [${dateStr}]`;
      }
    }

    // Group by vehicleNumber (the value from vehicleMap)
    if (!grouped[vehicleNumber]) {
      grouped[vehicleNumber] = [];
    }
    grouped[vehicleNumber].push(`. ${docName} ${status}`);
  });

  // Assemble the final message.
  // Each vehicle group starts with the vehicle number on a new line,
  // followed by each document detail on its own new line.
  // Groups are separated by a blank line.
  const parts = [];
  for (const [vehicleNumber, details] of Object.entries(grouped)) {
    const groupMessage = `(${vehicleNumber}) . ${details.join(', ')}`;
    parts.push(groupMessage);
  }
  return parts.join(' | ');
}


function formatDate(date) {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}


// -------------documentRenewalCheck

"use strict";
//# sourceMappingURL=index.js.map'use strict';
Object.defineProperty(exports, '__esModule', { value: true });
exports.documentRenewalCheck = void 0;

const admin = require('firebase-admin');
const axios = require('axios');
// const cors = require('cors')({ origin: true });
const functions = require('firebase-functions/v1');
// const { where } =require('@angular/fire/firestore');
const { getFirestore } = require('firebase-admin/firestore');
const { PubSub } = require('@google-cloud/pubsub');
const { firstValueFrom } = require('rxjs');
admin.initializeApp();

// const MSG91_API_KEY = '417710Am1SthGXxp65f990aeP1';
// const SMS_SENDER_ID = 'HMYDFS';
// const INTEGRATED_WHATSAPP_NUMBER = '919082858532';

exports.documentRenewalCheck = functions.pubsub
  .schedule('0 0 * * *') // Runs at midnight
  .timeZone('Asia/Kolkata')
  .onRun(async context => {
    const db = admin.firestore();
    try {
      const accountsSnapshot = await db.collection('accounts').get();
      const notificationsnapshot  = await db.collection('notificationMaster').get();
      const notificationMaster = notificationsnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // notificationMaster.forEach(async doc => {
      //   doc?.['notificationName'] === 'Document Renewal Alert'
      //     ? await this.DocumentRenewal(doc?.['id'])
      //     : null;
      // });
      const matchedDoc = notificationMaster.find(
        doc => doc?.['notificationName'] === 'Document Renewal Alert'
      );
      const notificationId = matchedDoc?.['id'] || null;
    //   console.log('notificationMaster', notificationMaster); // main start from here
      for (const accountDoc of accountsSnapshot.docs) {
        const accountId = accountDoc.id;
        await DocumentRenewal(accountId, notificationId);
      }
      return null;
    } catch (error) {
      console.error('❌ Error in dailyRenewalCheck:', error);
      return null;
    }
  });

async function DocumentRenewal(accountId, notificationId) {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const next15Days = new Date(today);
  next15Days.setDate(today.getDate() + 15);

  const todayMid = new Date();
  todayMid.setHours(0, 0, 0, 0);

  const tomorrowMid = new Date(todayMid);
  tomorrowMid.setDate(todayMid.getDate() + 1);

  const next15Mid = new Date(todayMid);
  next15Mid.setDate(todayMid.getDate() + 15);

  const last7Mid = new Date(todayMid);
  last7Mid.setDate(todayMid.getDate() - 7);


  const upcomingTomorrow = [];
  const upcoming15Days = [];
  const expired = [];
  let tomorrowMessage;
  let upcomingMessage;
  let expiredMessage;
//   console.log('notificationId', notificationId);
//   console.log('accountId', accountId);

  const docMasterSnap = await admin.firestore().collection(`accounts/${accountId}/documentMaster`)
    .get();
  const vehicleSnap = await admin.firestore().collection(`accounts/${accountId}/vehicleMaster`)
    .get();

  const docMasterMap = {};
  docMasterSnap.docs.forEach(doc => {
    const data = doc.data();
    docMasterMap[doc.id] = data.title || doc.id;
  });

  const vehicleMap = {};
  vehicleSnap.docs.forEach(doc => {
    const data = doc.data();
    vehicleMap[doc.id] = data.numberPlate || doc.id;
  });

      // This Part Send Notification By Role
    // 1) documentSchedule
    const scheduleSnapshot = await admin
      .firestore()
      .collection(`accounts/${accountId}/documentSchedule`).where('isSampleMode', 'in', ['Off','both'])
      .get();

    const scheduleData = scheduleSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // 2) notificationRecipient
    const notificationRecipientSnapshot = await admin
      .firestore()
      .collection(`accounts/${accountId}/notificationRecipient`)
      .get();

    const notificationRecipient = notificationRecipientSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

//   scheduleData.forEach(doc => {
//     const renewalDate = new Date(
//       doc.nextRenewal?.toDate?.() || doc.nextRenewal
//     );
//     if (renewalDate > today && renewalDate <= tomorrow) {
//       upcomingTomorrow.push(doc);
//     } else if (renewalDate > tomorrow && renewalDate <= next15Days) {
//       upcoming15Days.push(doc);
//     } else if (renewalDate <= today) {
//       expired.push(doc);
//     }
//   });

  scheduleData.forEach(doc => {
    // ensure a real Date object
    const raw = doc.nextRenewal;
    const renewalDate = raw?.toDate
      ? raw.toDate()
      : new Date(raw);

    if (renewalDate > todayMid  && renewalDate <= tomorrowMid ) {
      upcomingTomorrow.push(doc);
      console.log('upcomingTomorrow..',doc);
    }else if (renewalDate > todayMid && renewalDate <= next15Mid) {
      upcoming15Days.push(doc);
      console.log('upcoming15Days..',doc);
    }else if (renewalDate <= todayMid && renewalDate <= last7Mid) { // >= to change <=
      expired.push(doc);
      console.log('expired..',doc);
    }
  });

//   console.log('notificationRecipient ', notificationRecipient);
  const notificationRecipientUsers =
    notificationRecipient?.[0]?.['notificationRecipientUsers'] || [];
  const notificationRecipientRoles =
    notificationRecipient?.[0]?.['notificationRecipientRoles'] || [];
//   console.log('notificationRecipientUsers', notificationRecipientUsers);
//   console.log('notificationRecipientRoles', notificationRecipientRoles);

  // first for the notificationRecipientRoles
  const roleList = notificationRecipientRoles.filter(
    x => x.notificationId == notificationId
  );
//   console.log('roleList', roleList);

// 1) Fetch the entire roleUserAssociation sub‑collection
const roleUserAssocSnapshot = await admin
  .firestore()
  .collection(`accounts/${accountId}/roleUserAssociation`)
  .get();

// 2) Map each document into { id, …data }
const roleUserAssociation = roleUserAssocSnapshot.docs.map(doc => ({
  id: doc.id,
  ...doc.data()
}));


  const roleUserList = Array.from(
    new Map(
      roleUserAssociation.filter(x =>
          roleList.map(y => y.userIdOrRoleId).includes(x?.['RoleID'])
        )
        .map(x => [x?.['UserID'], x])
    ).values()
  ); 

//   console.log('roleUserList', roleUserList);

  // This Part Send Notification By User
  const userList = Array.from(
    new Map(
      notificationRecipientUsers
        .filter(x => x.notificationId === notificationId)
        .map(x => [x.userIdOrRoleId, x]) // Map by userIdOrRoleId
    ).values()
  );
//   console.log('userList', userList);

  const existingUserIds = new Set(roleUserList.map(x => x?.['UserID']));
  const filteredUserList = userList.filter(
    x => !existingUserIds.has(x.userIdOrRoleId)
  );
//   console.log('filteredUserList', filteredUserList);
  // const userRecipient = [...roleUserList, ...filteredUserList];
  // console.log("userRecipient",userRecipient);

  if (
    upcomingTomorrow.length > 0 ||
    upcoming15Days.length > 0 ||
    expired.length > 0
  ) {
    // console.log('upcomingTomorrow', upcomingTomorrow);
    // console.log('upcoming15Days', upcoming15Days);
    // console.log('expired', expired);

     tomorrowMessage = formatRenewalData(
      upcomingTomorrow,
      'upcoming',
      docMasterMap,
      vehicleMap
    );
     upcomingMessage = formatRenewalData(
      upcoming15Days,
      'upcoming',
      docMasterMap,
      vehicleMap
    );
     expiredMessage = formatRenewalData(
      expired,
      'expired',
      docMasterMap,
      vehicleMap
    );

    // console.log('tomorrowMessage', tomorrowMessage);
    // console.log('upcomingMessage', upcomingMessage);
    // console.log('expiredMessage', expiredMessage);
  }

  if (roleList && roleUserList) {
    roleUserList.forEach(x => {
      const roleId = x?.['RoleID'];
      const userId = x?.['UserID'];
      roleList.forEach(y => {
        if (y.userIdOrRoleId === roleId) {
          let data = {
            notificationId: y.notificationId,
            userIdOrRoleId: userId,
            allowDashboard: y.allowDashboard,
            allowSMS: y.allowSMS,
            allowEmail: y.allowEmail,
            allowWhatsApp: y.allowWhatsApp,
            userOrRole: y.userOrRole,
          };
          if (
            upcomingTomorrow.length > 0 ||
            upcoming15Days.length > 0 ||
            expired.length > 0
          ) {
            sendNotification(
              data,
              accountId,
              tomorrowMessage,
              upcomingMessage,
              expiredMessage
            );
          }
        }
      });
    });
  }
  if(filteredUserList.length > 0)
    {
      filteredUserList.forEach(y => {
          if (upcomingTomorrow.length > 0 || upcoming15Days.length > 0 || expired.length > 0) {
            sendNotification(y,accountId,tomorrowMessage, upcomingMessage, expiredMessage);
          }
      })
    }
}

async function sendNotification(
  data,
  accountId,
  tomorrowMessage,
  upcomingMessage,
  expiredMessage
) {
//   console.log('data.userIdOrRoleId', data.userIdOrRoleId);
//   console.log('tomorrowMessage', tomorrowMessage);
//   console.log('upcomingMessage', upcomingMessage);
//   console.log('expiredMessage', expiredMessage);

  if(data.allowWhatsApp){
    // 1) Query for documents where uid matches
  const employeeSnapshot = await admin
    .firestore()
    .collection(`accounts/${accountId}/employeeMaster`)
    .where('uid', '==', data.userIdOrRoleId)
    .get();

  // 2) Map into plain objects with their IDs
  const employeeDetail = employeeSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));


    let contactNumber = employeeDetail[0]?.['contactNumber1'] ?? employeeDetail[0]?.['contactNumber2'] ?? null;
    console.log('employeeDetail contactNumber', contactNumber);
    await sendWhatsAppNotification(contactNumber, tomorrowMessage, upcomingMessage, expiredMessage);
  }
  // if(data.allowSMS){
  //   await sendSMSNotification(data, tomorrowMessage, upcomingMessage, expiredMessage);
  // }
  // if(data.allowEmail){
  //   await sendEmailNotification(data, tomorrowMessage, upcomingMessage, expiredMessage);
  // }
  // if(data.allowDashboard){
  //   await sendDashboardNotification(data, tomorrowMessage, upcomingMessage, expiredMessage);
  // }

}

async function sendWhatsAppNotification(phoneNumber, tomorrowMessage, upcomingMessage, expiredMessage) {
//   const variable1 = 'MH022001: PUC (15/04/2025) | MH022231: Licence (15/04/2025), PUC (15/04/2025), Green-Certificate (15/04/2025)';
// const variable2 = 'MH024009: Green Certificate (20/04/2025), PUC (20/04/2025), Licence (18/04/2025)';
// const variable3 = 'MH022001: PUC - expired 4 days ago (10/04/2025) | MH022991: PUC - expired 3 days ago (11/04/2025), Green-Certificate - expired 5 days ago (09/04/2025)';
const options = {
  method: 'POST',
  url: 'https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/',
  headers: {
    authkey: MSG91_API_KEY,
    'content-type': 'application/json',
    accept: 'application/json'
  },
  data: {
    integrated_number: INTEGRATED_WHATSAPP_NUMBER,
    content_type: 'template',
    payload: {
      type: 'template',
      messaging_product: 'whatsapp',
      template: {
        name: 'renewal',
        language: {
          code: 'en_US',
          policy: 'deterministic'
        },
        to_and_components: [
          {
            to: [phoneNumber],
            components: {
              body_1: {
                type: 'text',
                value: tomorrowMessage || 'No documents due tomorrow.'
              },
              body_2: {
                type: 'text',
                value: upcomingMessage || 'No documents due in next 15 days.'
              },
              body_3: {
                type: 'text',
                value: expiredMessage || 'No documents expired recently.'
              }
            }
          }
        ]
      }
    }
  }
};

try {
  const { data } = await axios.request(options);
  console.log(`WhatsApp sent to ${phoneNumber}`, data);
  return data;
} catch (error) {
  console.error(`WhatsApp failed for ${phoneNumber}`, error.response?.data || error.message);
  throw error;
}
}


function formatRenewalData(data, type, docMasterMap, vehicleMap) {
  if (!data?.length) return '';

  // Group documents by vehicle number using the vehicleMap and docMasterMap
  const grouped = {};

  data.forEach(doc => {
    const vehicleId = doc.vehicleId || 'Unknown';
    const docId = doc.docMasterId || 'Document';
    const vehicleNumber = vehicleMap[vehicleId] || vehicleId;
    const docName = docMasterMap[docId] || docId;

    // Parse the renewal date (works with either Firestore Timestamps or Date objects)
    const rawDate = doc.nextRenewal?.toDate?.() || new Date(doc.nextRenewal);
    const dateStr = formatDate(rawDate); // e.g. "15/04/2025"

    let status = '';
    if (type === 'upcoming') {
      status = `- due on [${dateStr}]`;
    } else {
      const diffDays = Math.floor(
        (new Date().getTime() - rawDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 0) {
        status = `- expired today [${dateStr}]`;
      } else if (diffDays === 1) {
        status = `- expired 1 day ago [${dateStr}]`;
      } else if (diffDays <= 7) {
        status = `- expired ${diffDays} days ago [${dateStr}]`;
      } else {
        status = `- expired 7+ days ago [${dateStr}]`;
      }
    }

    // Group by vehicleNumber (the value from vehicleMap)
    if (!grouped[vehicleNumber]) {
      grouped[vehicleNumber] = [];
    }
    grouped[vehicleNumber].push(` ${docName} ${status}`);
  });

  // Assemble the final message.
  // Each vehicle group starts with the vehicle number on a new line,
  // followed by each document detail on its own new line.
  // Groups are separated by a blank line.
  const parts = [];
  for (const [vehicleNumber, details] of Object.entries(grouped)) {
    const groupMessage = `(${vehicleNumber}) . ${details.join(', ')}`;
    parts.push(groupMessage);
  }
  return parts.join(' | ');
}

function formatDate(date) {
  return `${String(date.getDate()).padStart(2, '0')}/${String(
    date.getMonth() + 1
  ).padStart(2, '0')}/${date.getFullYear()}`;
}


// ---------maintenanceServiceAlert----------------

"use strict";
//# sourceMappingURL=index.js.map'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.maintenanceServiceAlert = void 0;
const cron = require("node-cron");
const { Timestamp } = require("firebase-admin/firestore");
const { log } = require("firebase-functions/logger");
const axios = require("axios");
const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
admin.initializeApp();
// const db = admin.firestore();
// // Example Task: Maintenance Schedule Logic
// const MSG91_API_KEY = '417710Am1SthGXxp65f990aeP1';
// const SMS_SENDER_ID = 'HMYDFS';
// const INTEGRATED_WHATSAPP_NUMBER = '919082858532';
// const maintenanceServiceAlert = async () => {
  exports.maintenanceServiceAlert = functions.pubsub
    .schedule("0 0 * * *") // Runs at every 24 h0urs
    .timeZone("Asia/Kolkata")
    .onRun(async (context) => {
  try {
    const accountsSnapshot = await db.collection("accounts").get();
    const notificationsnapshot = await db
      .collection("notificationMaster")
      .get();
    const notificationMaster = notificationsnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    const matchedDoc = notificationMaster.find(
      (doc) => doc?.["notificationName"] === "Maintenance Service Alert"
    );
    const notificationId = matchedDoc?.["id"] || null;
    for (const accountDoc of accountsSnapshot.docs) {
      const accountId = accountDoc.id;
      //   console.log("notificationId", notificationId);
      //   console.log("accountId", accountId);
      await DocumentRenewal(accountId, notificationId);
    }
    return null;
  } catch (error) {
    console.error("❌ Error in maintenance schedule:", error);
  }
}
);

async function DocumentRenewal(accountId, notificationId) {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const next15Days = new Date(today);
  next15Days.setDate(today.getDate() + 15);

  const todayMid = new Date();
  todayMid.setHours(0, 0, 0, 0);

  const tomorrowMid = new Date(todayMid);
  tomorrowMid.setDate(todayMid.getDate() + 1);

  const next15Mid = new Date(todayMid);
  next15Mid.setDate(todayMid.getDate() + 15);

  const last7Mid = new Date(todayMid);
  last7Mid.setDate(todayMid.getDate() - 7);

  const upcomingTomorrow = [];
  const upcoming15Days = [];
  const expired = [];
  let tomorrowMessage;
  let upcomingMessage;
  let expiredMessage;
  const maintenanceListData = [];
  const itemMasterData = [];
  //   console.log('notificationId', notificationId);
  console.log("accountId", accountId);

  const vehicleSnap = await db
    .collection(`accounts/${accountId}/vehicleMaster`)
    .get();

  let itemMasterSnap = await db
    .collection(`accounts/${accountId}/serviceItemMaster`)
    .where("isSampleMode", "in", ["Off", "both"])
    .get();

  let maintenanceListSnap = await db
    .collection(`accounts/${accountId}/maintenanceTemplate`)
    .where("isSampleMode", "in", ["Off", "both"])
    .get();

  itemMasterSnap.forEach((doc) => {
    itemMasterData.push({ id: doc.id, ...doc.data() });
  });

  maintenanceListSnap.forEach((doc) => {
    maintenanceListData.push({ id: doc.id, ...doc.data() });
  });

  //   console.log("maintenanceListData", maintenanceListData);
  //   console.log("itemMasterData", itemMasterData);

  const mainListData = [...itemMasterData, ...maintenanceListData];

  const docMasterMap = {};
  mainListData.forEach((doc) => {
    docMasterMap[doc.id] = doc.itemName ?? doc.templateName ?? null;
  });

  //   console.log("docMasterMap", docMasterMap);

  const vehicleMap = {};
  vehicleSnap.docs.forEach((doc) => {
    const data = doc.data();
    vehicleMap[doc.id] = data.numberPlate || doc.id;
  });
  //   console.log("vehicleMap", vehicleMap);

  // This Part Send Notification By Role
  // 1) documentSchedule
  const scheduleSnapshot = await db
    .collection(`accounts/${accountId}/maintenanceSchedule`)
    .where("isSampleMode", "in", ["Off", "both"])
    .get();

  const scheduleData = scheduleSnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  // 2) notificationRecipient
  const notificationRecipientSnapshot = await db
    .collection(`accounts/${accountId}/notificationRecipient`)
    .where("isSampleMode", "in", ["Off", "both"])
    .get();

  const notificationRecipient = notificationRecipientSnapshot.docs.map(
    (doc) => ({
      id: doc.id,
      ...doc.data(),
    })
  );
  console.log("notificationRecipient", notificationRecipient);

  scheduleData.forEach((doc) => {
    doc.selectedItems.forEach((item) => {
      const raw = item.nextDueDate;
      const renewalDate = raw instanceof Timestamp ? raw.toDate() : raw;
      if (renewalDate > todayMid && renewalDate <= tomorrowMid) {
        upcomingTomorrow.push({ ...item, vehicle: doc.selectedVehicle });
      } else if (renewalDate > todayMid && renewalDate <= next15Mid) {
        upcoming15Days.push({ ...item, vehicle: doc.selectedVehicle });
      } else if (renewalDate <= todayMid && renewalDate >= last7Mid) {
        expired.push({ ...item, vehicle: doc.selectedVehicle });
      }
    });
  });

  const notificationRecipientUsers =
    notificationRecipient?.[0]?.["notificationRecipientUsers"] || [];
  const notificationRecipientRoles =
    notificationRecipient?.[0]?.["notificationRecipientRoles"] || [];

  console.log("notificationRecipientUsers ", notificationRecipientUsers);
  console.log("notificationRecipientRoles", notificationRecipientRoles);

  const roleList = notificationRecipientRoles.filter(
    (x) => x.notificationId == notificationId
  );
  // console.log("roleList", roleList);

  // 1) Fetch the entire roleUserAssociation sub‑collection
  const roleUserAssocSnapshot = await db
    .collection(`accounts/${accountId}/roleUserAssociation`)
    .get();

  // 2) Map each document into { id, …data }
  const roleUserAssociation = roleUserAssocSnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
  //   console.log("roleUserAssociation", roleUserAssociation);
  //   console.log("filteredUserList", filteredUserList);

  const roleUserList = Array.from(
    new Map(
      roleUserAssociation
        .filter((x) =>
          roleList.map((y) => y.userIdOrRoleId).includes(x?.["RoleID"])
        )
        .map((x) => [x?.["UserID"], x])
    ).values()
  );

  const userList = Array.from(
    new Map(
      notificationRecipientUsers
        .filter((x) => x.notificationId === notificationId)
        .map((x) => [x.userIdOrRoleId, x]) // Map by userIdOrRoleId
    ).values()
  );

  const existingUserIds = new Set(roleUserList.map((x) => x?.["UserID"]));
  const filteredUserList = userList.filter(
    (x) => !existingUserIds.has(x.userIdOrRoleId)
  );

  if (
    upcomingTomorrow.length > 0 ||
    upcoming15Days.length > 0 ||
    expired.length > 0
  ) {
    // console.log('upcomingTomorrow', upcomingTomorrow);
    // console.log('upcoming15Days', upcoming15Days);
    // console.log('expired', expired);

    tomorrowMessage = formatRenewalData(
      upcomingTomorrow,
      "upcoming",
      docMasterMap,
      vehicleMap
    );
    upcomingMessage = formatRenewalData(
      upcoming15Days,
      "upcoming",
      docMasterMap,
      vehicleMap
    );
    expiredMessage = formatRenewalData(
      expired,
      "expired",
      docMasterMap,
      vehicleMap
    );

    // console.log("tomorrowMessage", tomorrowMessage);
    // console.log("upcomingMessage", upcomingMessage);
    // console.log("expiredMessage", expiredMessage);
  }

  if (roleList && roleUserList) {
    roleUserList.forEach((x) => {
      const roleId = x?.["RoleID"];
      const userId = x?.["UserID"];
      roleList.forEach((y) => {
        if (y.userIdOrRoleId === roleId) {
          let data = {
            notificationId: y.notificationId,
            userIdOrRoleId: userId,
            allowDashboard: y.allowDashboard,
            allowSMS: y.allowSMS,
            allowEmail: y.allowEmail,
            allowWhatsApp: y.allowWhatsApp,
            userOrRole: y.userOrRole,
          };
          if (
            upcomingTomorrow.length > 0 ||
            upcoming15Days.length > 0 ||
            expired.length > 0
          ) {
            sendNotification(
              data,
              accountId,
              tomorrowMessage,
              upcomingMessage,
              expiredMessage
            );
          }
        }
      });
    });
  }
  if (filteredUserList.length > 0) {
    filteredUserList.forEach((y) => {
      if (
        upcomingTomorrow.length > 0 ||
        upcoming15Days.length > 0 ||
        expired.length > 0
      ) {
        sendNotification(
          y,
          accountId,
          tomorrowMessage,
          upcomingMessage,
          expiredMessage
        );
      }
    });
  }
}

async function sendNotification(
  data,
  accountId,
  tomorrowMessage,
  upcomingMessage,
  expiredMessage
) {
  console.log("data sendNotification", data);
  if (data.allowWhatsApp) {
    // 1) Query for documents where uid matches
    const employeeSnapshot = await db.collection(`accounts/${accountId}/employeeMaster`)
      .where("uid", "==", data.userIdOrRoleId)
      .get();

    // 2) Map into plain objects with their IDs
    const employeeDetail = employeeSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    let contactNumber =
      employeeDetail[0]?.["contactNumber1"] ??
      employeeDetail[0]?.["contactNumber2"] ??
      null;
    console.log("employeeDetail contactNumber", contactNumber);
    await sendWhatsAppNotification(
      contactNumber,
      tomorrowMessage,
      upcomingMessage,
      expiredMessage
    );
  }
}

async function sendWhatsAppNotification(
  phoneNumber,
  tomorrowMessage,
  upcomingMessage,
  expiredMessage
) {
  //   const variable1 = 'MH022001: PUC (15/04/2025) | MH022231: Licence (15/04/2025), PUC (15/04/2025), Green-Certificate (15/04/2025)';
  // const variable2 = 'MH024009: Green Certificate (20/04/2025), PUC (20/04/2025), Licence (18/04/2025)';
  // const variable3 = 'MH022001: PUC - expired 4 days ago (10/04/2025) | MH022991: PUC - expired 3 days ago (11/04/2025), Green-Certificate - expired 5 days ago (09/04/2025)';
  const options = {
    method: "POST",
    url: "https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/",
    headers: {
      authkey: MSG91_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    data: {
      integrated_number: INTEGRATED_WHATSAPP_NUMBER,
      content_type: "template",
      payload: {
        type: "template",
        messaging_product: "whatsapp",
        template: {
          name: "maintenance_service_alert",
          language: {
            code: "en_US",
            policy: "deterministic",
          },
          to_and_components: [
            {
              to: [phoneNumber],
              components: {
                body_1: {
                  type: "text",
                  value: tomorrowMessage || "No documents due tomorrow.",
                },
                body_2: {
                  type: "text",
                  value: upcomingMessage || "No documents due in next 15 days.",
                },
                body_3: {
                  type: "text",
                  value: expiredMessage || "No documents expired recently.",
                },
              },
            },
          ],
        },
      },
    },
  };

  try {
    const { data } = await axios.request(options);
    console.log(`WhatsApp sent to ${phoneNumber}`, data);
    return data;
  } catch (error) {
    console.error(
      `WhatsApp failed for ${phoneNumber}`,
      error.response?.data || error.message
    );
    throw error;
  }
}

function formatRenewalData(data, type, docMasterMap, vehicleMap) {
  if (!data?.length) return "";
  // Group documents by vehicle number using the vehicleMap and docMasterMap
  const grouped = {};
  //   console.log("data",data);

  data.forEach((doc) => {
    const vehicleId = doc.vehicle || "Unknown";
    const docId = doc.itemName || "Document";
    const vehicleNumber = vehicleMap[vehicleId] || vehicleId;
    const docName = docMasterMap[docId] || docId;

    // Parse the renewal date (works with either Firestore Timestamps or Date objects)
    const rawDate = doc.nextDueDate?.toDate?.() || new Date(doc.nextDueDate);
    const dateStr = formatDate(rawDate); // e.g. "15/04/2025"

    let status = "";
    if (type === "upcoming") {
      status = `- service due on [${dateStr}]`;
    } else {
      const diffDays = Math.floor(
        (new Date().getTime() - rawDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 0) {
        status = `- service expired today [${dateStr}]`;
      } else if (diffDays === 1) {
        status = `- service expired 1 day ago [${dateStr}]`;
      } else if (diffDays <= 7) {
        status = `- service expired ${diffDays} days ago [${dateStr}]`;
      } else {
        status = `- service expired 7+ days ago [${dateStr}]`;
      }
    }

    // Group by vehicleNumber (the value from vehicleMap)
    if (!grouped[vehicleNumber]) {
      grouped[vehicleNumber] = [];
    }
    grouped[vehicleNumber].push(` ${docName} ${status}`);
  });

  // Assemble the final message.
  // Each vehicle group starts with the vehicle number on a new line,
  // followed by each document detail on its own new line.
  // Groups are separated by a blank line.
  const parts = [];
  for (const [vehicleNumber, details] of Object.entries(grouped)) {
    const groupMessage = `(${vehicleNumber}) . ${details.join(", ")}`;
    parts.push(groupMessage);
  }
  return parts.join(" | ");
}

function formatDate(date) {
  return `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}/${date.getFullYear()}`;
}

// // Schedule to run every 1 minute
// cron.schedule("* * * * *", maintenanceServiceAlert);

// module.exports = maintenanceServiceAlert;


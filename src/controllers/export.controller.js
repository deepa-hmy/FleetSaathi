const { commonResponseHandler } = require("../helpers/common.response.helpers");
const { dynamicGeneratePdf } = require("../services/pdf.services");
module.exports = {
  exportFile: async (req, res) => {
    try {
      let template = req.body?.tempalate;
      if (req.body?.groupBy) template = "group-by";
      else if (!template) template = "document-expiry-tracker";
      const doc = await dynamicGeneratePdf({
        tempalate: `${template}.ejs`,
        dataObj: req.body,
      });
      return await commonResponseHandler(
        res,
        200,
        "PDF generated successfully",
        doc
      );
    } catch (error) {
      console.log("error", error);
      return await commonResponseHandler(res, 500, error.message, error);
    }
  },
};

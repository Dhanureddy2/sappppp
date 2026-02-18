sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel",
    "sap/ui/export/Spreadsheet"
], function (Controller, MessageToast, JSONModel, Spreadsheet) {

"use strict";

return Controller.extend("com.ui5pdfextracter.ui5pdfuploader.controller.Main", {

    file: null,

    // File Selection
    onFileSelect: function (oEvent) {

        this.file = oEvent.getParameter("files")[0];

        if (this.file) {
            MessageToast.show("Selected: " + this.file.name);
        }

    },

  
  



    // Extract Text from PDF
    onExtractText: function () {

        if (!this.file) {
            MessageToast.show("Select PDF first");
            return;
        }

        var reader = new FileReader();
        var that = this;

        reader.onload = function (event) {

            var typedarray = new Uint8Array(event.target.result);

            pdfjsLib.getDocument(typedarray).promise.then(function (pdf) {

                var fullText = "";
                var totalPages = pdf.numPages;
                var processedPages = 0;

                for (let i = 1; i <= totalPages; i++) {

                    pdf.getPage(i).then(function (page) {

                        page.getTextContent().then(function (content) {

                            content.items.forEach(function (item) {
                                fullText += item.str + "\n";
                            });

                            processedPages++;

                            if (processedPages === totalPages) {

                                that.byId("textArea").setValue(fullText);

                                that.extractAllPilgrims(fullText);

                                MessageToast.show("Extraction complete");

                            }

                        });

                    });

                }

            });

        };

        reader.readAsArrayBuffer(this.file);

    },

    // Extract pilgrims and bind to table
    extractAllPilgrims: function (text) {

        var pilgrims = [];

        var nameRegex = /Pilgrim Name\s*:\s*([^\n]+)/g;
        var dateRegex = /Booking Date\s*:\s*(\d{2}-\d{2}-\d{4})/g;
        var amountRegex = /Amount\s*:\s*₹?\s*(\d+)/g;
        var bookingIdRegex = /Group Booking ID\s*:\s*([A-Z0-9]+)/g;
        var genderRegex = /Gender\/Age\s*:\s*([^\n]+)/g;

        var names = text.match(nameRegex) || [];
        var dates = text.match(dateRegex) || [];
        var amounts = text.match(amountRegex) || [];
        var bookingIds = text.match(bookingIdRegex) || [];
        var genders = text.match(genderRegex) || [];

        for (var i = 0; i < names.length; i++) {

            pilgrims.push({

                name: names[i].split(":")[1].trim(),
                date: dates[i] ? dates[i].split(":")[1].trim() : "",
                amount: amounts[i] ? amounts[i].split(":")[1].replace("₹", "").trim() : "",
                bookingId: bookingIds[i] ? bookingIds[i].split(":")[1].trim() : "",
                genderAge: genders[i] ? genders[i].split(":")[1].trim() : ""

            });

        }

        var oModel = new JSONModel({
            pilgrims: pilgrims
        });

        this.byId("pilgrimTable").setModel(oModel, "pilgrimModel");

    },

    // Export Excel
    onExportExcel: function () {

        var oTable = this.byId("pilgrimTable");
        var oModel = oTable.getModel("pilgrimModel");

        if (!oModel) {
            MessageToast.show("No data to export");
            return;
        }

        var aData = oModel.getProperty("/pilgrims");

        if (!aData || aData.length === 0) {
            MessageToast.show("No data available");
            return;
        }

        var aColumns = [

            { label: "Pilgrim Name", property: "name" },
            { label: "Booking Date", property: "date" },
            { label: "Amount", property: "amount" },
            { label: "Booking ID", property: "bookingId" },
            { label: "Gender/Age", property: "genderAge" }

        ];

        var oSettings = {

            workbook: {
                columns: aColumns
            },

            dataSource: aData,

            fileName: "Pilgrim_Data.xlsx"

        };

        var oSpreadsheet = new Spreadsheet(oSettings);

        oSpreadsheet.build().finally(function () {
            oSpreadsheet.destroy();
        });

    }

});

});

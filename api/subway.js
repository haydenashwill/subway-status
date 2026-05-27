export default async function handler(req, res) {
  try {
    const response = await fetch(
      "https://api.mta.info/api/serviceAlerts?format=json",
      {
        headers: {
          "x-api-key": process.env.MTA_API_KEY || "",
        },
      }
    );
    const data = await response.json();
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch MTA data" });
  }
}
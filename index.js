const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const admin = require("firebase-admin");
require("dotenv").config();
var serviceAccount = require("./food-sharing-website-efe15-firebase-adminsdk-fbsvc-6cf9176835.json");

//middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.tdfrnmj.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }

  const idToken = authHeader.split(" ")[1];

  try {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.firebaseUser = decodedToken; // You can access user info like uid, email, etc.
    next();
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Unauthorized: Invalid token from catch" });
  }
};

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();

    const foodsCollection = client.db("Foods").collection("foodsCollections");
    const addFoodCollection = client
      .db("Foods")
      .collection("addFoodCollection");
    const requestedCollection = client
      .db("Foods")
      .collection("requestedCollection");

    // show 6 featured foods
    app.get("/featured-foods", async (req, res) => {
      const featuredFoods = await foodsCollection
        .find()
        .sort({ quantity: -1 })
        .limit(6)
        .toArray();
      res.send(featuredFoods);
    });

    // show  available foods
    app.get("/available-foods", async (req, res) => {
      const cursor = foodsCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });

    // collect data from request food form and sent to mongodb
    app.post("/requested-food", async (req, res) => {
      console.log("data in the server", req.body);
      const newUser = req.body;
      const result = await requestedCollection.insertOne(newUser);
      res.send(result);
    });

    // get the data from mongodb and show in the client side
    app.get("/requested-food", async (req, res) => {
      const cursor = requestedCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });

    app.get("/food-details/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await foodsCollection.findOne(query);
      res.send(result);
    });

    // sent data to foodsCollection after getting addFood form
    app.post("/users", async (req, res) => {
      console.log("data in the server", req.body);
      const newUser = req.body;
      const result1 = await foodsCollection.insertOne(newUser);
      const result2 = await addFoodCollection.insertOne(newUser);
      res.send(result1, result2);
    });

    app.delete("/manage-my-foods/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await addFoodCollection.deleteOne(query);
      res.send(result);
    });

    // get data from addFoodCollection and show manage my food
    app.get("/manage-my-foods", async (req, res) => {
      const cursor = addFoodCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });

    app.get("/manage-my-foods/:id", async (req, res) => {
      const id = req.params.id;
      const food = await addFoodCollection.findOne({ _id: new ObjectId(id) });
      res.send(food);
    });

    app.put("/updated-food-details/:id", async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;

      const filter = { _id: new ObjectId(id) };
      const updateDoc = {
        $set: {
          name: updatedData.name,
          image: updatedData.image,
          quantity: updatedData.quantity,
          location: updatedData.location,
          description: updatedData.description,
          postedAt: updatedData.postedAt,
          category: updatedData.category,
          price: updatedData.price,
        },
      };
      const result = await addFoodCollection.updateOne(filter, updateDoc);
      res.send(result);
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", verifyFirebaseToken, async (req, res) => {
  console.log("done");
  console.log(req.firebaseUser);

  res.send("Food is cooking");
});

app.listen(port, () => {
  console.log(`Food Sharing server is running on port ${port}`);
});

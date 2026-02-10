const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'db.json');

// Initial state
let data = {
    pets: [],
    applications: []
};

// Load data if exists
if (fs.existsSync(DB_FILE)) {
    try {
        data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch (e) {
        console.error("Error loading JSON database, starting fresh:", e);
    }
}

function saveData() {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

const db = {
    serialize(callback) {
        callback();
    },

    get(sql, params, callback) {
        if (sql.includes('SELECT count(*)')) {
            callback(null, { count: data.pets.length });
        } else {
            callback(new Error("Query not supported: " + sql));
        }
    },

    all(sql, params, callback) {
        let results = [...data.pets];
        if (sql.includes('WHERE type = ?')) {
            const type = params[0];
            results = results.filter(p => p.type === type);
        }
        callback(null, results);
    },

    run(sql, params, callback) {
        if (sql.includes('CREATE TABLE')) {
            // No-op
        } else if (sql.includes('INSERT INTO pets')) {
            const [name, breed, age, type, description, image_url] = params;
            const newPet = {
                id: data.pets.length + 1,
                name, breed, age, type, description, image_url,
                status: 'Available'
            };
            data.pets.push(newPet);
            saveData();
        } else if (sql.includes('INSERT INTO applications')) {
            const [pet_id, applicant_name, email, message] = params;
            const newApp = {
                id: data.applications.length + 1,
                pet_id, applicant_name, email, message,
                timestamp: new Date().toISOString()
            };
            data.applications.push(newApp);
            saveData();
            if (callback) {
                const context = { lastID: newApp.id };
                callback.call(context, null);
                return;
            }
        }
        if (callback) callback(null);
    },

    prepare(sql) {
        return {
            run(...params) {
                db.run(sql, params);
            },
            finalize() {
                // No-op
            }
        };
    }
};

// Seeding logic (moved from original database.js)
db.serialize(() => {
    db.run("CREATE TABLE IF NOT EXISTS pets (...)");
    db.run("CREATE TABLE IF NOT EXISTS applications (...)");

    db.get("SELECT count(*) as count FROM pets", [], (err, row) => {
        if (row && row.count === 0) {
            console.log("Seeding initial pet data (JSON)...");
            const pets = [
                {
                    name: 'Bella',
                    breed: 'Golden Retriever',
                    age: '2 Yrs',
                    type: 'dog',
                    description: 'A friendly and playful Golden Retriever who loves kids.',
                    image_url: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'
                },
                {
                    name: 'Luna',
                    breed: 'Siamese',
                    age: '1 Yr',
                    type: 'cat',
                    description: 'A calm and independent Siamese cat looking for a quiet home.',
                    image_url: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'
                },
                {
                    name: 'Charlie',
                    breed: 'Beagle',
                    age: '3 Yrs',
                    type: 'dog',
                    description: 'An energetic Beagle who loves outdoor adventures.',
                    image_url: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'
                },
                {
                    name: 'Max',
                    breed: 'German Shepherd',
                    age: '4 Yrs',
                    type: 'dog',
                    description: 'Loyal and protective German Shepherd, great for active families.',
                    image_url: 'https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'
                },
                {
                    name: 'Cleo',
                    breed: 'Persian',
                    age: '5 Yrs',
                    type: 'cat',
                    description: 'Fluffy and affectionate Persian cat who loves naps.',
                    image_url: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'
                }
            ];

            const stmt = db.prepare("INSERT INTO pets (name, breed, age, type, description, image_url) VALUES (?, ?, ?, ?, ?, ?)");
            pets.forEach(pet => {
                stmt.run(pet.name, pet.breed, pet.age, pet.type, pet.description, pet.image_url);
            });
            stmt.finalize();
            console.log("Seeding complete.");
        }
    });
});

module.exports = db;

const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const ServiceSchema = new mongoose.Schema({
    serviceName: { type: String, required: true },
    description: { type: String },
    price: { type: String, required: true },
    duration: { type: String, required: true },
    targetAnimal: { type: String, enum: ['Dog', 'Cat', 'Bird', 'Other', 'All'], default: 'All' },
    createdAt: { type: Date, default: Date.now }
});

const Service = mongoose.models.Service || mongoose.model('Service', ServiceSchema);

const seedServices = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        console.log('Connected to MongoDB');

        await Service.deleteMany({});
        console.log('Cleared existing services');

        const newServices = [
            // --- DOG SERVICES ---
            { targetAnimal: 'Dog', serviceName: 'Basic Dog Bath', description: 'Deep cleansing bath, towel dry, and brush out for dogs.', price: '₹600', duration: '45 mins' },
            { targetAnimal: 'Dog', serviceName: 'Full Dog Grooming', description: 'Bath, breed-specific haircut, nail clipping, and ear cleaning.', price: '₹1800', duration: '2 hours' },
            { targetAnimal: 'Dog', serviceName: 'De-shedding Treatment', description: 'Specialized brushing and undercoat removal to reduce shedding.', price: '₹1200', duration: '1 hour' },
            { targetAnimal: 'Dog', serviceName: 'Flea & Tick Dog Spa', description: 'Medicated bath to remove and prevent fleas and ticks.', price: '₹1500', duration: '1.5 hours' },

            // --- CAT SERVICES ---
            { targetAnimal: 'Cat', serviceName: 'Cat Dry Bath', description: 'Waterless foam bath and brush out for cats who hate water.', price: '₹500', duration: '30 mins' },
            { targetAnimal: 'Cat', serviceName: 'Lion Cut Grooming', description: 'Traditional lion cut styling and full body trim for long-haired cats.', price: '₹2000', duration: '2 hours' },
            { targetAnimal: 'Cat', serviceName: 'Cat Nail Trim & Cap', description: 'Nail trimming followed by soft claw cap application.', price: '₹400', duration: '30 mins' },
            { targetAnimal: 'Cat', serviceName: 'Feline Spa & Detangle', description: 'Gentle detangling, ear cleaning, and relaxing massage.', price: '₹1500', duration: '1.5 hours' },

            // --- BIRD SERVICES ---
            { targetAnimal: 'Bird', serviceName: 'Beak Trimming', description: 'Professional and safe beak filing/trimming for pet birds.', price: '₹400', duration: '20 mins' },
            { targetAnimal: 'Bird', serviceName: 'Wing Clipping', description: 'Safe wing feather clipping to prevent indoor flight accidents.', price: '₹300', duration: '15 mins' },
            { targetAnimal: 'Bird', serviceName: 'Bird Nail Filing', description: 'Gentle dremel filing for sharp bird talons.', price: '₹300', duration: '15 mins' },
            { targetAnimal: 'Bird', serviceName: 'Full Bird Care Check', description: 'Beak, wing, and nail maintenance combo package.', price: '₹800', duration: '45 mins' },

            // --- OTHER/SMALL ANIMAL SERVICES ---
            { targetAnimal: 'Other', serviceName: 'Small Pet Nail Trim', description: 'Nail clipping for rabbits, guinea pigs, or ferrets.', price: '₹200', duration: '15 mins' },
            { targetAnimal: 'Other', serviceName: 'Rabbit Grooming', description: 'Gentle brushing, detangling, and sanitary trim for rabbits.', price: '₹700', duration: '45 mins' },
            { targetAnimal: 'Other', serviceName: 'Small Pet Bath', description: 'Safe, warm bath for ferrets or other small mammals.', price: '₹500', duration: '30 mins' },
            { targetAnimal: 'Other', serviceName: 'Teeth Check & File', description: 'Incisor check and gentle filing for rodents/rabbits.', price: '₹400', duration: '20 mins' }
        ];

        await Service.insertMany(newServices);
        console.log('Successfully added new services');

        mongoose.connection.close();
    } catch (error) {
        console.error('Error seeding services:', error);
        mongoose.connection.close();
    }
};

seedServices();

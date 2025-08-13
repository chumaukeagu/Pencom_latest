// Quick test script to verify MySQL connection
import mysql from 'mysql2/promise';

async function testMySQLDirectly() {
  try {
    console.log('Starting direct MySQL connection test...');
    
    const connectionString = 'mysql+mysqlconnector://snapnet:%40snapnet123@snapnet-chatbot-poc.mysql.database.azure.com:3306/pencom_poc';
    
    // Parse connection string
    const url = new URL(connectionString.replace('mysql+mysqlconnector://', 'mysql://'));
    
    const config = {
      host: url.hostname,
      port: parseInt(url.port) || 3306,
      user: url.username,
      password: decodeURIComponent(url.password || ''),
      database: url.pathname.substring(1),
      ssl: {
        rejectUnauthorized: false
      },
      connectTimeout: 30000,
      acquireTimeout: 30000,
      timeout: 30000
    };

    console.log(`Connection details: ${config.user}@${config.host}:${config.port}/${config.database}`);
    console.log('Password length:', config.password.length);

    const connection = await mysql.createConnection(config);
    console.log('Connected successfully!');
    
    // Test basic query
    const [rows] = await connection.execute('SELECT 1 as test');
    console.log('SELECT 1 result:', rows);
    
    // Try to show tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('Tables found:', Array.isArray(tables) ? tables.length : 0);
    if (Array.isArray(tables) && tables.length > 0) {
      console.log('First few tables:', tables.slice(0, 5));
    }
    
    await connection.end();
    console.log('Connection test completed successfully!');
    
  } catch (error: any) {
    console.error('MySQL connection failed:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      syscall: error.syscall
    });
  }
}

testMySQLDirectly();
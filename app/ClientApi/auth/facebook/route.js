import { NextResponse } from 'next/server'; 
import { connectDB } from '@/lib/mongodb'; 
import jwt from 'jsonwebtoken'; 
import axios from 'axios';

const JWT_SECRET = process.env.JWT_SECRET; 
const FACEBOOK_APP_ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET;

// Function to get user's country from IP 
async function getCountryFromIP(request) {   
  try {     
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip');     
    if (!ip) return 'Unknown';      
    
    const response = await fetch(`https://ipapi.co/${ip}/country_name`);     
    if (!response.ok) return 'Unknown';          
    
    const country = await response.text();     
    return country.trim() || 'Unknown';   
  } catch (error) {     
    console.error('Error getting country:', error);     
    return 'Unknown';   
  } 
}

export async function POST(request) {   
  try {     
    const { accessToken, name } = await request.json();
    
    if (!accessToken) {       
      return NextResponse.json({ message: 'Facebook access token is required' }, { status: 400 });     
    }      

    // Validate Facebook token
    const debugTokenResponse = await axios.get(
      `https://graph.facebook.com/debug_token?input_token=${accessToken}&access_token=${FACEBOOK_APP_ID}|${FACEBOOK_APP_SECRET}`
    );

    const tokenInfo = debugTokenResponse.data.data;
    
    if (!tokenInfo.is_valid) {
      return NextResponse.json({ message: 'Invalid Facebook token' }, { status: 400 });
    }

    // Fetch user details from Facebook
    const userResponse = await axios.get(
      `https://graph.facebook.com/v12.0/me?fields=id,name,email&access_token=${accessToken}`
    );

    const facebookUser = userResponse.data;

    // Connect to database     
    const db = await connectDB();
    
    // Check if user exists     
    let user = await db.collection('clientuser').findOne({ 
      $or: [
        { email: facebookUser.email }, 
        { 'socialIds.facebook': facebookUser.id }
      ]
    });     

    if (!user) {       
      // Get country for new users only       
      const country = await getCountryFromIP(request);
      
      // Create new user if doesn't exist       
      const result = await db.collection('clientuser').insertOne({         
        email: facebookUser.email,         
        name: facebookUser.name || name,         
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${facebookUser.email}`,         
        country,         
        isFacebook: true,
        socialIds: {
          facebook: facebookUser.id
        },
        createdAt: new Date(),         
        lastLogin: new Date()       
      });             

      user = {         
        _id: result.insertedId,         
        email: facebookUser.email,         
        name: facebookUser.name || name,         
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${facebookUser.email}`,         
        country,         
        isFacebook: true       
      };     
    } else {       
      // Update last login time and social ID if not exists      
      await db.collection('clientuser').updateOne(         
        { _id: user._id },         
        {            
          $set: {             
            lastLogin: new Date(),
            name: facebookUser.name || user.name,
            ...(user.socialIds?.facebook ? {} : { 
              socialIds: { 
                ...user.socialIds, 
                facebook: facebookUser.id 
              } 
            })
          }         
        }       
      );     
    }      

    // Generate JWT token     
    const token = jwt.sign(       
      {         
        userId: user._id.toString(),         
        email: user.email       
      },       
      JWT_SECRET,       
      { expiresIn: '24h' }     
    );      

    // Create response with user data     
    const response = NextResponse.json({       
      message: 'Facebook login successful',       
      user: {         
        id: user._id.toString(),         
        email: user.email,         
        name: user.name,
        avatar: user.avatar,
        country: user.country,
        isFacebook: true
      }
    });

    // Set JWT cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 86400,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Facebook authentication error:', error);
    return NextResponse.json({
      message: 'Authentication failed: ' + error.message
    }, {
      status: 500
    });
  }
}
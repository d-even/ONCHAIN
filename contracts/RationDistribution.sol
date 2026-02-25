// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract RationDistribution {
    // Admin address as specified
    address public constant ADMIN_ADDRESS = 0x30e77463369433E6D3d33873C1CCD965ca308440;
    
    // Structs
    struct Distributor {
        address contractAddress;
        string name;
        string location;
        bool isActive;
        bool isRegistered;
        uint256 registrationTime;
    }
    
    struct User {
        address walletAddress;
        string rationId;
        string name;
        uint256 familySize;
        bool isActive;
        bool isRegistered;
        uint256 registrationTime;
    }
    
    struct Supply {
        uint256 id;
        address distributor;
        uint256 rice;      // in kg
        uint256 wheat;     // in kg
        uint256 sugar;     // in kg
        uint256 oil;       // in liters
        uint256 timestamp;
        uint256 blockNumber;
    }
    
    struct Distribution {
        uint256 id;
        address distributor;
        address user;
        uint256 rice;      // in kg
        uint256 wheat;     // in kg
        uint256 sugar;     // in kg
        uint256 oil;       // in liters
        uint256 timestamp;
        uint256 blockNumber;
        string month;      // YYYY-MM format
    }
    
    // State variables
    mapping(address => Distributor) public distributors;
    mapping(address => User) public users;
    mapping(uint256 => Supply) public supplies;
    mapping(uint256 => Distribution) public distributions;
    mapping(address => uint256[]) public distributorSupplies;
    mapping(address => uint256[]) public userDistributions;
    
    address[] public registeredDistributors;
    address[] public registeredUsers;
    
    uint256 public supplyCounter = 0;
    uint256 public distributionCounter = 0;
    
    // Events
    event DistributorRegistered(address indexed contractAddress, string name, string location);
    event UserRegistered(address indexed walletAddress, string rationId, string name, uint256 familySize);
    event SupplyAdded(uint256 indexed supplyId, address indexed distributor, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil);
    event GoodsDistributed(uint256 indexed distributionId, address indexed distributor, address indexed user, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil, string month);
    event PermissionGranted(address indexed account, string accountType);
    event RegistrationRequested(address indexed requester, uint8 role, string metadata);
    event RegistrationApproved(address indexed requester, uint8 role);
    
    // Modifiers
    modifier onlyAdmin() {
        require(msg.sender == ADMIN_ADDRESS, "Only admin can perform this action");
        _;
    }
    
    modifier onlyRegisteredDistributor() {
        require(distributors[msg.sender].isRegistered && distributors[msg.sender].isActive, "Only registered and active distributors can perform this action");
        _;
    }

    // Role enum: 0 - None, 1 - User, 2 - Distributor
    enum Role { None, User, Distributor }

    mapping(address => Role) public roles;

    struct RegistrationRequest {
        address requester;
        uint8 role; // 1 = user, 2 = distributor
        string metadata; // optional JSON or description
        uint256 timestamp;
    }

    mapping(address => RegistrationRequest) public pendingRequests;
    address[] public pendingRequestList;
    
    // Admin functions
    function registerDistributor(
        address _contractAddress,
        string memory _name,
        string memory _location
    ) external onlyAdmin {
        require(!distributors[_contractAddress].isRegistered, "Distributor already registered");
        
        distributors[_contractAddress] = Distributor({
            contractAddress: _contractAddress,
            name: _name,
            location: _location,
            isActive: true,
            isRegistered: true,
            registrationTime: block.timestamp
        });
        
        registeredDistributors.push(_contractAddress);
        
        emit DistributorRegistered(_contractAddress, _name, _location);
        emit PermissionGranted(_contractAddress, "distributor");
    }
    
    function registerUser(
        address _walletAddress,
        string memory _rationId,
        string memory _name,
        uint256 _familySize
    ) external onlyAdmin {
        require(!users[_walletAddress].isRegistered, "User already registered");
        
        users[_walletAddress] = User({
            walletAddress: _walletAddress,
            rationId: _rationId,
            name: _name,
            familySize: _familySize,
            isActive: true,
            isRegistered: true,
            registrationTime: block.timestamp
        });
        
        registeredUsers.push(_walletAddress);
        
        emit UserRegistered(_walletAddress, _rationId, _name, _familySize);
        emit PermissionGranted(_walletAddress, "user");
    }

    // Submit a registration request for approval by admin
    function submitRegistration(uint8 _role, string memory _metadata) external {
        require(_role == 1 || _role == 2, "Invalid role");
        require(pendingRequests[msg.sender].requester == address(0), "Request already pending");
        require(roles[msg.sender] == Role.None, "Already registered");

        pendingRequests[msg.sender] = RegistrationRequest({
            requester: msg.sender,
            role: _role,
            metadata: _metadata,
            timestamp: block.timestamp
        });

        pendingRequestList.push(msg.sender);

        emit RegistrationRequested(msg.sender, _role, _metadata);
    }

    // Admin approves a pending registration
    function approveRegistration(address _requester) external onlyAdmin {
        RegistrationRequest memory req = pendingRequests[_requester];
        require(req.requester != address(0), "No pending request");

        // Set role and perform registration bookkeeping
        if (req.role == 1) {
            // User
            users[_requester] = User({
                walletAddress: _requester,
                rationId: "",
                name: "",
                familySize: 1,
                isActive: true,
                isRegistered: true,
                registrationTime: block.timestamp
            });
            registeredUsers.push(_requester);
            roles[_requester] = Role.User;
            emit UserRegistered(_requester, "", "", 1);
        } else if (req.role == 2) {
            // Distributor
            distributors[_requester] = Distributor({
                contractAddress: _requester,
                name: "",
                location: "",
                isActive: true,
                isRegistered: true,
                registrationTime: block.timestamp
            });
            registeredDistributors.push(_requester);
            roles[_requester] = Role.Distributor;
            emit DistributorRegistered(_requester, "", "");
        }

        // Remove pending request
        delete pendingRequests[_requester];

        // Remove from pendingRequestList (simple linear remove)
        for (uint256 i = 0; i < pendingRequestList.length; i++) {
            if (pendingRequestList[i] == _requester) {
                pendingRequestList[i] = pendingRequestList[pendingRequestList.length - 1];
                pendingRequestList.pop();
                break;
            }
        }

        emit RegistrationApproved(_requester, req.role);
        emit PermissionGranted(_requester, req.role == 1 ? "user" : "distributor");
    }

    // Get list of pending request addresses
    function getPendingRequests() external view returns (address[] memory) {
        return pendingRequestList;
    }

    // Get a pending request by address
    function getPendingRequest(address _addr) external view returns (address requester, uint8 role, string memory metadata, uint256 timestamp) {
        RegistrationRequest memory req = pendingRequests[_addr];
        return (req.requester, req.role, req.metadata, req.timestamp);
    }
    
    function supplyGoods(
        address _distributorAddress,
        uint256 _rice,
        uint256 _wheat,
        uint256 _sugar,
        uint256 _oil
    ) external onlyAdmin returns (uint256) {
        require(distributors[_distributorAddress].isRegistered, "Distributor not registered");
        require(distributors[_distributorAddress].isActive, "Distributor not active");
        
        supplyCounter++;
        
        supplies[supplyCounter] = Supply({
            id: supplyCounter,
            distributor: _distributorAddress,
            rice: _rice,
            wheat: _wheat,
            sugar: _sugar,
            oil: _oil,
            timestamp: block.timestamp,
            blockNumber: block.number
        });
        
        distributorSupplies[_distributorAddress].push(supplyCounter);
        
        emit SupplyAdded(supplyCounter, _distributorAddress, _rice, _wheat, _sugar, _oil);
        
        return supplyCounter;
    }
    
    function deactivateDistributor(address _distributorAddress) external onlyAdmin {
        require(distributors[_distributorAddress].isRegistered, "Distributor not registered");
        distributors[_distributorAddress].isActive = false;
    }
    
    function deactivateUser(address _userAddress) external onlyAdmin {
        require(users[_userAddress].isRegistered, "User not registered");
        users[_userAddress].isActive = false;
    }
    
    // Distributor functions
    function distributeGoods(
        address _userAddress,
        uint256 _rice,
        uint256 _wheat,
        uint256 _sugar,
        uint256 _oil,
        string memory _month
    ) external onlyRegisteredDistributor returns (uint256) {
        require(users[_userAddress].isRegistered, "User not registered");
        require(users[_userAddress].isActive, "User not active");
        
        distributionCounter++;
        
        distributions[distributionCounter] = Distribution({
            id: distributionCounter,
            distributor: msg.sender,
            user: _userAddress,
            rice: _rice,
            wheat: _wheat,
            sugar: _sugar,
            oil: _oil,
            timestamp: block.timestamp,
            blockNumber: block.number,
            month: _month
        });
        
        userDistributions[_userAddress].push(distributionCounter);
        
        emit GoodsDistributed(distributionCounter, msg.sender, _userAddress, _rice, _wheat, _sugar, _oil, _month);
        
        return distributionCounter;
    }
    
    // View functions
    function getDistributor(address _address) external view returns (Distributor memory) {
        return distributors[_address];
    }
    
    function getUser(address _address) external view returns (User memory) {
        return users[_address];
    }
    
    function getSupply(uint256 _supplyId) external view returns (Supply memory) {
        return supplies[_supplyId];
    }
    
    function getDistribution(uint256 _distributionId) external view returns (Distribution memory) {
        return distributions[_distributionId];
    }
    
    function getDistributorSupplies(address _distributorAddress) external view returns (uint256[] memory) {
        return distributorSupplies[_distributorAddress];
    }
    
    function getUserDistributions(address _userAddress) external view returns (uint256[] memory) {
        return userDistributions[_userAddress];
    }
    
    function getAllDistributors() external view returns (address[] memory) {
        return registeredDistributors;
    }
    
    function getAllUsers() external view returns (address[] memory) {
        return registeredUsers;
    }
    
    function getRegisteredDistributorsCount() external view returns (uint256) {
        return registeredDistributors.length;
    }
    
    function getRegisteredUsersCount() external view returns (uint256) {
        return registeredUsers.length;
    }
    
    function getTotalSupplies() external view returns (uint256) {
        return supplyCounter;
    }
    
    function getTotalDistributions() external view returns (uint256) {
        return distributionCounter;
    }
    
    // Function to check if an address is the admin
    function isAdmin(address _address) external pure returns (bool) {
        return _address == ADMIN_ADDRESS;
    }
    
    // Function to get admin address
    function getAdminAddress() external pure returns (address) {
        return ADMIN_ADDRESS;
    }
}